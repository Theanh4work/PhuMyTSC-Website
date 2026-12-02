import axios from "axios";
import {
  url_login_api,
  environment,
  url_session_status,
  getServicesUrl,
  getLogoutUrl,
  getSessionStatusUrl,
} from "./url";

const urlApi = getServicesUrl;
const urlLoginApi = url_login_api;
const urlLogoutApi = getLogoutUrl;

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const TOKEN_REFRESH_THRESHOLD_MS = 5 * 60 * 1000; // Refresh 5 minutes before expiry
const AUTO_REFRESH_RETRY_DELAY_MS = 30 * 1000;
const MIN_REFRESH_DELAY_MS = 5 * 1000;

// Static auth headers for login authentication
const LOGIN_AUTH_HEADERS = {
  "X-Sof-User-Token": process.env.REACT_APP_LOGIN_AUTH_TOKEN || "8c4f2b9a71d6e3c9f0ab42d5e8c1f7a39b6d0e4f1a2c8b7d5e9f3a1c6b4d2e8",
  "Content-Type": "application/json",
  Accept: "application/json",
};

// Static auth headers for service authentication after login
const SERVICES_AUTH_HEADERS = {
  "X-Sof-User-Token": process.env.REACT_APP_SERVICES_AUTH_TOKEN || process.env.REACT_APP_LOGIN_AUTH_TOKEN || "8c4f2b9a71d6e3c9f0ab42d5e8c1f7a39b6d0e4f1a2c8b7d5e9f3a1c6b4d2e8",
  "SOF-User-Token": process.env.REACT_APP_SERVICES_AUTH_TOKEN || process.env.REACT_APP_LOGIN_AUTH_TOKEN || "8c4f2b9a71d6e3c9f0ab42d5e8c1f7a39b6d0e4f1a2c8b7d5e9f3a1c6b4d2e8",
  "Content-Type": "application/json",
  Accept: "application/json",
};

const LOGIN_REQUEST_CONFIG = {
  headers: LOGIN_AUTH_HEADERS,
  timeout: 5000,
};

const LOGOUT_REQUEST_CONFIG = (token) => ({
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-SOF-USER-TOKEN": token,
  },
  timeout: 5000,
});

let authCache = null;
let authExpiry = null;
let lastCredentials = null;
let refreshPromise = null;
let autoRefreshTimer = null;
let autoRefreshEnabled = false;
let sessionConflictHandler = null;
let sessionExpiredHandler = null;
const SESSION_CONFLICT_CODE = "session_conflict";
const SESSION_STATUS_ACTION = "session_status";

const normalizeSessionStatusResponse = (data) => {
  if (!data || typeof data !== "object") {
    return {
      success: false,
      valid: false,
      message: data && data.message ? data.message : "invalid_response",
    };
  }

  if (typeof data.valid === "boolean") {
    return data;
  }

  if (String(data.message || "").toLowerCase() === SESSION_CONFLICT_CODE) {
    return {
      ...data,
      success: false,
      valid: false,
      message: SESSION_CONFLICT_CODE,
    };
  }

  return {
    ...data,
    valid: Boolean(data.success),
  };
};

const shouldAttemptSessionStatusFallback = (error) => {
  if (!error) {
    return false;
  }

  if (!error.response) {
    return true;
  }

  const status = error.response.status;
  return status === 404 || status === 500 || status === 0;
};

const isInvalidAuthResponse = (data) => {
  if (data === null || data === undefined) {
    return false;
  }

  if (typeof data === "string") {
    const normalized = data.toLowerCase();
    return normalized === "invalid" || normalized.includes("invalid token");
  }

  const message = data.message || data.error || data.statusMessage;
  if (!message) {
    return false;
  }

  const normalizedMessage = String(message).toLowerCase();
  return (
    normalizedMessage === "invalid" ||
    normalizedMessage.includes("invalid token")
  );
};

const isSessionConflictResponse = (data) => {
  if (!data) {
    return false;
  }
  const message =
    typeof data === "string"
      ? data
      : data.message || data.error || data.statusMessage;
  if (!message) {
    return false;
  }
  return String(message).toLowerCase() === SESSION_CONFLICT_CODE;
};

export const setSessionConflictHandler = (handler) => {
  sessionConflictHandler = typeof handler === "function" ? handler : null;
};

export const setSessionExpiredHandler = (handler) => {
  sessionExpiredHandler = typeof handler === "function" ? handler : null;
};

export const notifySessionExpired = () => {
  if (typeof sessionExpiredHandler === "function") {
    try {
      sessionExpiredHandler();
    } catch (notifyError) {
      console.error("Session expiry handler failed:", notifyError);
    }
  }
};

const notifySessionConflict = (message) => {
  if (typeof sessionConflictHandler === "function") {
    try {
      sessionConflictHandler(message);
    } catch (notifyError) {
      console.error("Session conflict handler failed:", notifyError);
    }
  }
};

function clearAutoRefreshTimer() {
  if (autoRefreshTimer) {
    clearTimeout(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function scheduleAutoRefresh() {
  clearAutoRefreshTimer();

  if (!autoRefreshEnabled || !authExpiry || !lastCredentials) {
    return;
  }

  const now = Date.now();
  let refreshDelay = authExpiry - TOKEN_REFRESH_THRESHOLD_MS - now;

  if (!Number.isFinite(refreshDelay) || refreshDelay <= 0) {
    refreshDelay = MIN_REFRESH_DELAY_MS;
  }

  autoRefreshTimer = setTimeout(async () => {
    try {
      await getAuthToken(true);
    } catch (error) {
      console.error(
        "Automatic token refresh failed, will retry shortly:",
        error?.message || error,
      );
      autoRefreshTimer = setTimeout(
        scheduleAutoRefresh,
        AUTO_REFRESH_RETRY_DELAY_MS,
      );
      return;
    }

    scheduleAutoRefresh();
  }, refreshDelay);
}

const getDefaultDeviceType = () => {
  if (typeof navigator === "undefined") {
    return "desktop";
  }

  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
    navigator.userAgent || "",
  )
    ? "mobile"
    : "desktop";
};

const buildCredentialsPayload = (
  username,
  password,
  deviceType = getDefaultDeviceType(),
  typeCode = process.env.REACT_APP_TYPE_SOF_CODE || "ERP",
) => ({
  method: "loginUser",
  username,
  password,
  deviceType,
  "TYPE-SOF-CODE": typeCode,
});

const getResponseUserCode = (result) =>
  result?.username || result?.code || result?.userCode || result?.txtUserName || "";

const getResponseCmsVersion = (result) => {
  const rawVersion =
    result?.cmsver ??
    result?.cmsVer ??
    result?.cms_version ??
    result?.cms_ver ??
    result?.CMSVER ??
    result?.CMS_VER ??
    result?.response?.cmsver ??
    result?.response?.cmsVer ??
    result?.response?.cms_version ??
    result?.response?.cms_ver ??
    result?.response?.CMSVER ??
    result?.response?.CMS_VER ??
    1;
  const version = Number(rawVersion);
  return Number.isFinite(version) ? version : 1;
};

const cacheAuthResult = (
  result,
  fallbackDeviceType = lastCredentials?.deviceType || getDefaultDeviceType(),
) => {
  const code = getResponseUserCode(result);
  authCache = {
    token: result.token,
    code,
    manv: result.manv || result.employeeCode || result.employee_code || "",
    userId: result.userId || 1,
    role: result.role,
    chiNhanh: result.chiNhanh,
    deviceType: result.deviceType || fallbackDeviceType,
    right: result.right,
    counter: result.counter,
    // Keep the schema version together with the token so every service
    // request can send the same version selected during login.
    cmsver: getResponseCmsVersion(result),
  };
  authExpiry = Date.now() + TOKEN_TTL_MS;
  scheduleAutoRefresh();
  return authCache;
};

const performLoginHandshake = async (credentials, options = {}) => {
  const payload = {
    ...credentials,
  };

  if (options.forceLogout) {
    payload.forceLogout = true;
  }

  if (options.currentToken) {
    payload.currentToken = options.currentToken;
  }

  if (options.vcode !== undefined && options.vcode !== null) {
    payload.vcode = options.vcode;
  }

  const res = await axios.post(urlLoginApi, payload, LOGIN_REQUEST_CONFIG);
  return res.data;
};

const requestLoginToken = async (credentials, options = {}) => {
  if (!credentials) {
    throw new Error("Missing credentials for login request");
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const result = await performLoginHandshake(credentials, options);

    if (result?.requiresForceLogout) {
      throw new Error("force_logout_required");
    }

    if (!result || !result.token || !getResponseUserCode(result)) {
      throw new Error(result?.message || "Invalid API response");
    }

    return cacheAuthResult(result);
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
};

export function startTokenAutoRefresh() {
  autoRefreshEnabled = true;
  scheduleAutoRefresh();
}

export function stopTokenAutoRefresh() {
  autoRefreshEnabled = false;
  clearAutoRefreshTimer();
}

export async function refreshAuthToken() {
  return getAuthToken(true);
}

async function getAuthToken(forceRefresh = false) {
  if (!forceRefresh && authCache && authExpiry && Date.now() < authExpiry) {
    return authCache;
  }

  if (!lastCredentials) {
    throw new Error("Invalid session. Please log in again.");
  }

  try {
    return await requestLoginToken(lastCredentials, {
      currentToken: authCache?.token,
    });
  } catch (error) {
    console.error("API server not available:", error.message);
    authCache = null;
    authExpiry = null;
    throw new Error("Cannot reach API server");
  }
}

export async function getAuthHeaders(forceRefresh = false) {
  // Return static auth headers with user token if available
  try {
    const authData = await getAuthToken(forceRefresh);
    let storedCmsVersion = authData.cmsver;
    if (!storedCmsVersion && typeof window !== "undefined") {
      try {
        const storedUser = JSON.parse(localStorage.getItem("pmbh_user") || "{}");
        storedCmsVersion = storedUser?.cmsver;
      } catch (_error) {
        storedCmsVersion = undefined;
      }
    }
    return {
      ...SERVICES_AUTH_HEADERS,
      "x-user-username": authData.code,
      "x-user-code": authData.code,
      "x-user-token": authData.token,
      "x-user-right": authData.right,
      "x-user-counter": authData.counter,
      "X-USER-CODE": authData.code,
      "X-USER-TOKEN": authData.token,
      "X-USER-RIGHT": authData.right,
      "X-USER-COUNTER": authData.counter,
      "X-CMS-Version": String(storedCmsVersion || 1),
    };
  } catch (error) {
    // Keep cmsver on requests even when the in-memory token cache is not
    // initialized yet (for example immediately after a page reload).
    let storedCmsVersion = 1;
    if (typeof window !== "undefined") {
      try {
        const storedUser = JSON.parse(localStorage.getItem("pmbh_user") || "{}");
        if (Number.isFinite(Number(storedUser?.cmsver))) {
          storedCmsVersion = Number(storedUser.cmsver);
        }
      } catch (_error) {
        // Use the safe default below.
      }
    }
    return {
      ...SERVICES_AUTH_HEADERS,
      "X-CMS-Version": String(storedCmsVersion),
    };
  }
}

async function callApiWithAuth(payload, retryCount = 0) {
  try {
    const headers = await getAuthHeaders(retryCount > 0);
    const apiUrl = typeof urlApi === "function" ? urlApi() : urlApi;
    const res = await axios.post(apiUrl, payload, { headers });
    const data = res.data;

    if (isSessionConflictResponse(data)) {
      clearAuthCache();
      notifySessionConflict(
        "Tài khoản được đăng nhập ở nơi khác. Vui lòng đăng nhập lại.",
      );
      const conflictError = new Error(SESSION_CONFLICT_CODE);
      conflictError.code = SESSION_CONFLICT_CODE;
      throw conflictError;
    }

    if (isInvalidAuthResponse(data)) {
      if (retryCount === 0) {
        try {
          await refreshAuthToken();
        } catch (refreshError) {
          console.error(
            "Failed to refresh token after invalid API response:",
            refreshError,
          );
          throw refreshError;
        }
        return callApiWithAuth(payload, 1);
      }

      throw new Error("Authentication token invalid after retry");
    }

    return data;
  } catch (error) {
    if (error.response && error.response.status === 401 && retryCount === 0) {
      authCache = null;
      authExpiry = null;
      return callApiWithAuth(payload, 1);
    }
    if (error.response?.status === 401) {
      notifySessionExpired();
    }
    throw error;
  }
}

export async function login(username, password, options = {}) {
  const credentials = buildCredentialsPayload(
    username,
    password,
    options.deviceType || getDefaultDeviceType(),
    options.typeCode || process.env.REACT_APP_TYPE_SOF_CODE || "ERP",
  );
  lastCredentials = credentials;

  try {
    //console.log("vào vòng try");


    const handshakeResponse = await performLoginHandshake(credentials, {
      forceLogout: Boolean(options.forceLogout),
      currentToken: options.currentToken || authCache?.token,
      vcode: options.vcode,
    });
    //console.log("hs resp: ", handshakeResponse);

    if (handshakeResponse?.requiresForceLogout) {
      return {
        success: false,
        requiresForceLogout: true,
        message: handshakeResponse.message,
        code: getResponseUserCode(handshakeResponse),
        chiNhanh: handshakeResponse.chiNhanh,
      };
    }

    if (handshakeResponse?.requires_captcha) {
      return {
        success: false,
        requires_captcha: true,
        captcha_data: handshakeResponse.captcha_data,
        message: handshakeResponse.message || "Vui lòng xác minh Captcha",
      };
    }

    if (
      !handshakeResponse ||
      !handshakeResponse.token ||
      !getResponseUserCode(handshakeResponse)
    ) {
      return {
        success: false,
        message: handshakeResponse?.message || "Đăng nhập thất bại",
        error_code: handshakeResponse?.error_code,
      };
    }

    const authData = cacheAuthResult(handshakeResponse);
    startTokenAutoRefresh();

    // Prefer domain/method from server response; fallback to current login URL
    let domainFromUrl = null;
    let methodFromUrl = null;
    try {
      // const base =
      //   (typeof window !== "undefined" && window?.location?.origin) ||
      //   environment?.apiOrigin ||
      //   "http://v2.des.erp.banhangonline.top:8002";
      const base =
        (typeof window !== "undefined" && window?.location?.origin) ||
        environment?.apiOrigin ||
        "http://localhost:3000";
      const loginUrl =
        typeof urlLoginApi === "function" ? urlLoginApi() : urlLoginApi;
      const apiUrl = new URL(loginUrl, base);
      domainFromUrl = apiUrl.hostname + (apiUrl.port ? ":" + apiUrl.port : "");
      methodFromUrl = apiUrl.protocol.replace(":", "");
    } catch (e) {
      // Silent fallback if URL parsing fails
      domainFromUrl = null;
      methodFromUrl = null;
    }

    const domain = handshakeResponse?.domain || domainFromUrl;
    const method = handshakeResponse?.method || methodFromUrl;

    return {
      success: true,
      token: authData.token,
      userCode: authData.code,
      manv: authData.manv || handshakeResponse?.manv || "",
      role: authData.role,
      chiNhanh: authData.chiNhanh,
      deviceType: authData.deviceType,
      domain,

      method,
      right: authData.right,
      counter: authData.counter,
      expireWarning: handshakeResponse?.expireWarning || false,
      expireDate: handshakeResponse?.expireDate || "",
      daysRemaining: handshakeResponse?.daysRemaining ?? 999,
      invalidDate: handshakeResponse?.invalidDate || handshakeResponse?.daysRemaining === -999,
      expiryMessage: handshakeResponse?.message || "",
      receiptId: handshakeResponse?.receiptId || handshakeResponse?.orderId,
      email: handshakeResponse?.email || handshakeResponse?.userCode || "",
      website: handshakeResponse?.website || "",
      iTokenUpload: handshakeResponse?.iTokenUpload || "",
      cmsver: getResponseCmsVersion(handshakeResponse),
    };
  } catch (error) {
    console.log("Vào vòng catch");

    const responseData = error.response?.data;
    console.log("responseDta:  ",responseData);
    
    const messageFromServer = responseData?.message;
        console.log("messageFromServer:  ",messageFromServer);

    const status = error.response?.status;
            console.log("status:  ",status);

    const headers = error.response?.headers;
            console.log("headers:  ",headers);


    console.error("Login error:", messageFromServer || error.message);
    if (status) {
      console.error("Response status:", status);
    }
    if (headers) {
      console.error("Response headers:", headers);
    }

    if (responseData?.requires_captcha) {
      return {
        success: false,
        requires_captcha: true,
        captcha_data: responseData.captcha_data,
        message: messageFromServer || "Vui lòng xác minh Captcha",
        status,
      };
    }

    return {
      success: false,
      message: messageFromServer || error.message || "Đăng nhập thất bại",
      error_code: responseData?.error_code,
      status,
    };
  }
}

export async function performLogout(
  username,
  token,
  deviceType = getDefaultDeviceType(),
) {
  const payload = {
    method: "logoutUser",
    username,
    deviceType,
  };

  try {
    const logoutUrl =
      typeof urlLogoutApi === "function" ? urlLogoutApi() : urlLogoutApi;
    const res = await axios.post(
      logoutUrl,
      payload,
      LOGOUT_REQUEST_CONFIG(token),
    );
    return res.data;
  } catch (error) {
    console.error("Logout API error:", error);
    return { success: false, message: error.message };
  }
}

export function clearAuthCache() {
  stopTokenAutoRefresh();
  authCache = null;
  authExpiry = null;
  lastCredentials = null;
}

export async function verifySession(code, token) {
  if (!code || !token) {
    throw new Error("missing_session_info");
  }

  const payload = {
    code,
    token,
  };

  try {
    const sessionUrl =
      typeof getSessionStatusUrl === "function"
        ? getSessionStatusUrl()
        : url_session_status;
    const res = await axios.post(sessionUrl, payload, LOGIN_REQUEST_CONFIG);
    return normalizeSessionStatusResponse(res.data);
  } catch (error) {
    if (!shouldAttemptSessionStatusFallback(error)) {
      throw error;
    }

    const fallbackPayload = {
      ...payload,
      action: SESSION_STATUS_ACTION,
    };

    const fallbackResponse = await axios.post(
      urlLoginApi,
      fallbackPayload,
      LOGIN_REQUEST_CONFIG,
    );
    return normalizeSessionStatusResponse(fallbackResponse.data);
  }
}

export const authDebug = {
  get cache() {
    return authCache;
  },
  get expiresAt() {
    return authExpiry;
  },
  get hasCredentials() {
    return Boolean(lastCredentials);
  },
};

const apiLoginService = {
  login,
  performLogout,
  getAuthHeaders,
  clearAuthCache,
  verifySession,
  startTokenAutoRefresh,
  stopTokenAutoRefresh,
  refreshAuthToken,
  authDebug,
  environment,
  callApiWithAuth,
  get urlLogoutApi() {
    return typeof urlLogoutApi === "function" ? urlLogoutApi() : urlLogoutApi;
  },
  setSessionConflictHandler,
  setSessionExpiredHandler,
};

export default apiLoginService;
