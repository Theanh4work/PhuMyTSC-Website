import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { message, Modal } from "antd";
import {
  login as apiLogin,
  performLogout,
  clearAuthCache,
  setSessionConflictHandler,
  setSessionExpiredHandler,
} from "../services/apiLogin";
import {
  setApiSessionConflictHandler,
  testServiceConnection,
  loadUserPermissions, // Thêm import này
  setImageServerConfig,
  clearImageServerConfig,
} from "../services/apiServices";
import { changePassword as apiChangePassword } from "../services/changePasswordService";
import { setDynamicApiConfig, clearDynamicApiConfig } from "../services/url";

const AuthContext = createContext();

const CMS_V2_COLUMNS = {
  wb_lv0006: new Set(["lv120", "lv121", "lv122", "lv123", "lv124"]),
};

const CMS_V2_FEATURES = new Set([
  "websiteCategoryClassification",
  "websiteCertification",
]);

const CMS_V3_FEATURES = new Set([
  "websiteStructuredContentEditor",
]);

const SHOULD_LOAD_USER_PERMISSIONS =
  process.env.REACT_APP_ENABLE_USER_PERMISSIONS === "true";

const normalizeCmsVersion = (value) => {
  const envVersion = Number(process.env.REACT_APP_CMS_VERSION || 1);
  const version = Number(value);
  let normalizedVersion = (Number.isFinite(version) && value !== null) ? version : envVersion;
  if (normalizedVersion < 1) normalizedVersion = 1;
  return Math.min(normalizedVersion, envVersion);
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được sử dụng trong AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpiredCountdown, setSessionExpiredCountdown] = useState(null);
  const sessionExpiredTimerRef = useRef(null);

  const handleForcedLogout = useCallback((conflictMessage, skipServerLogout = false) => {
    // Read from localStorage to avoid closure issues with user state
    try {
      const storedUserRaw = localStorage.getItem("pmbh_user");
      if (storedUserRaw) {
        const storedUser = JSON.parse(storedUserRaw);
        if (!skipServerLogout && storedUser && storedUser.taiKhoan && storedUser.token) {
          performLogout(
            storedUser.taiKhoan,
            storedUser.token,
            storedUser.deviceType,
          ).catch((err) => {
            console.warn("Server-side logout request failed:", err);
          });
        }
      }
    } catch (e) {
      console.warn("Error parsing user for server logout:", e);
    }

    setUser(null);
    setIsAuthenticated(false);
    clearAuthCache();
    clearDynamicApiConfig(); // Reset all dynamic URLs to default
    clearImageServerConfig();
    localStorage.removeItem("pmbh_user");
    localStorage.removeItem("pmbh_token");
    if (conflictMessage) {
      message.warning(conflictMessage);
    }
  }, []);

  const handleSessionExpired = useCallback(() => {
    if (sessionExpiredTimerRef.current) {
      return;
    }

    clearAuthCache();
    let secondsRemaining = 5;
    setSessionExpiredCountdown(secondsRemaining);
    sessionExpiredTimerRef.current = setInterval(() => {
      secondsRemaining -= 1;
      if (secondsRemaining <= 0) {
        clearInterval(sessionExpiredTimerRef.current);
        sessionExpiredTimerRef.current = null;
        setSessionExpiredCountdown(null);
        handleForcedLogout(null, true);
        return;
      }

      setSessionExpiredCountdown(secondsRemaining);
    }, 1000);
  }, [handleForcedLogout]);

  useEffect(() => () => {
    if (sessionExpiredTimerRef.current) {
      clearInterval(sessionExpiredTimerRef.current);
    }
  }, []);

  useEffect(() => {
    // Clear session trước, không restore từ localStorage
    // App yêu cầu logout mỗi lần restart
    localStorage.removeItem("pmbh_user");
    localStorage.removeItem("pmbh_token");

    setLoading(false);
  }, []);

  useEffect(() => {
    setSessionConflictHandler(handleForcedLogout);
    setApiSessionConflictHandler(handleForcedLogout);
    setSessionExpiredHandler(handleSessionExpired);
    return () => {
      setSessionConflictHandler(null);
      setApiSessionConflictHandler(null);
      setSessionExpiredHandler(null);
    };
  }, [handleForcedLogout, handleSessionExpired]);

  // Tạm thời tắt polling session mỗi 5 giây
  // Chỉ hiện thông báo khi user thao tác và nhận lỗi "invalid" từ API
  // useEffect(() => {
  //   if (!user?.taiKhoan || !user?.token) {
  //     return undefined;
  //   }
  //
  //   let cancelled = false;
  //   const pollIntervalMs = 5000;
  //
  //   const pollSession = async () => {
  //     try {
  //       const status = await verifySession(user.taiKhoan, user.token);
  //       if (!status?.valid && !cancelled) {
  //         const reason = status?.message === 'session_conflict'
  //           ? 'Tài khoản của bạn đã được đăng nhập ở nơi khác. Vui lòng đăng nhập lại.'
  //           : 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.';
  //         handleForcedLogout(reason);
  //       }
  //     } catch (error) {
  //       if (cancelled) {
  //         return;
  //       }
  //       const rawMessage = error?.response?.data?.message || error?.message;
  //       if (rawMessage === 'session_conflict') {
  //         handleForcedLogout('Tài khoản của bạn đã được đăng nhập ở nơi khác. Vui lòng đăng nhập lại.');
  //       }
  //     }
  //   };
  //
  //   pollSession();
  //   const intervalId = setInterval(pollSession, pollIntervalMs);
  //   return () => {
  //     cancelled = true;
  //     clearInterval(intervalId);
  //   };
  // }, [user?.taiKhoan, user?.token, handleForcedLogout]);

  const login = async (taiKhoan, matKhau, options = {}) => {
    try {
      // Demo accounts for testing
      const demoAccounts = [
        {
          username: "admin",
          password: "admin",
          role: "Admin",
          chiNhanh: "Chi nhánh chính",
        },
        {
          username: "manager",
          password: "123",
          role: "Manager",
          chiNhanh: "Chi nhánh 1",
        },
        {
          username: "user",
          password: "123",
          role: "User",
          chiNhanh: "Chi nhánh 2",
        },
        {
          username: "demo",
          password: "demo",
          role: "Demo",
          chiNhanh: "Chi nhánh demo",
        },
      ];

      // Check demo accounts first
      const demoAccount = demoAccounts.find(
        (acc) => acc.username === taiKhoan && acc.password === matKhau,
      );

      if (demoAccount) {
        const userData = {
          id: demoAccount.username,
          taiKhoan: demoAccount.username,
          hoTen: demoAccount.username,
          vaiTro: demoAccount.role,
          email: `${demoAccount.username}@demo.com`,
          token: `demo_token_${Date.now()}`,
          deviceType: options.deviceType || "desktop",
          chiNhanh: demoAccount.chiNhanh,
          manv: demoAccount.manv || "",
          cmsver: 2,
        };

        setUser(userData);
        setIsAuthenticated(true);

        localStorage.setItem("pmbh_user", JSON.stringify(userData));
        localStorage.setItem("pmbh_token", userData.token);

        return { success: true };
      }

      // If not demo account, try real API
      const result = await apiLogin(taiKhoan, matKhau, options);

      if (result.requiresForceLogout) {
        return {
          success: false,
          requiresForceLogout: true,
          message: result.message || "Tài khoản đang đăng nhập ở thiết bị khác",
        };
      }

      // Check for unauthorized service access
      if (!result.success) {
        if (result.requires_captcha) {
          return result;
        }
        return {
          success: false,
          message: result.message || "Đăng nhập thất bại",
          error_code: result.error_code,
        };
      }

      if (result.success && result.userCode && result.token) {
        // Kiểm tra ngày hết hạn - sử dụng kết quả từ backend
        // Backend trả về: expireWarning, expireDate, daysRemaining
        const { expireWarning, expireDate, daysRemaining } = result;

        // Nếu có cảnh báo hết hạn, trả về cho FE xử lý hiển thị
        if (expireWarning) {
          if (daysRemaining < 0) {
            // Đã hết hạn hoặc ngày không hợp lệ - không cho authenticate
            const defaultMessage = result.invalidDate
              ? "Ngày hết hạn không hợp lệ. Vui lòng liên hệ admin."
              : "Tài khoản đã hết hạn sử dụng";

            return {
              success: false,
              expired: true,
              expireWarning: true,
              expireDate: expireDate,
              daysRemaining: daysRemaining,
              invalidDate: result.invalidDate || false,
              receiptId: result.receiptId,
              token: result.token,
              email: result.email || "",
              message: result.expiryMessage || defaultMessage,
            };
          } else {
            // Sắp hết hạn - KHÔNG set isAuthenticated ở đây
            // Trả về cho FE hiển thị modal cảnh báo trước
            // FE sẽ gọi lại với option confirmWarning=true nếu người dùng bỏ qua
            return {
              success: true,
              needsWarningConfirmation: true,
              expireWarning: true,
              expireDate: expireDate,
              daysRemaining: daysRemaining,
              receiptId: result.receiptId,
              token: result.token,
              email: result.email || "",
              // Lưu thông tin để FE có thể hoàn tất đăng nhập sau
              _loginData: {
                userCode: result.userCode,
                manv: result.manv || "",
                role: result.role,
                chiNhanh: result.chiNhanh,
                counter: result.counter,
                right: result.right,
                domain: result.domain,
                method: result.method,
                deviceType: result.deviceType,
                website: result.website || "",
                iTokenUpload: result.iTokenUpload || "",
                cmsver: normalizeCmsVersion(result.cmsver),
              },
            };
          }
        }

        // Set dynamic API config from login response
        if (result.domain && result.method) {
          setDynamicApiConfig({
            domain: result.domain,
            method: result.method,
          });
        }

        // // Test service connection before proceeding
        // try {
        //   const serviceTest = await testServiceConnection();
        //   if (!serviceTest.success) {
        //     // Service not available - rollback and show error
        //     clearDynamicApiConfig();
        //     return {
        //       success: false,
        //       message:
        //         serviceTest.message || "Không thể kết nối đến máy chủ dịch vụ",
        //       error_code: "service_unavailable",
        //     };
        //   }
        // } catch (testError) {
        //   console.error("Service connection test failed:", testError);
        //   clearDynamicApiConfig();
        //   return {
        //     success: false,
        //     message:
        //       "Không thể kết nối đến máy chủ dịch vụ. Vui lòng kiểm tra lại.",
        //     error_code: "service_connection_failed",
        //   };
        // }

        const userData = {
          id: result.userCode,
          taiKhoan: result.userCode,
          hoTen: result.userCode,
          manv: result.manv || "",
          vaiTro: result.role || "user",
          email: "",
          token: result.token,
          deviceType: result.deviceType || options.deviceType || "desktop",
          chiNhanh: result.chiNhanh,
          counter: result.counter,
          right: result.right,
          website: result.website || "",
          iTokenUpload: result.iTokenUpload || "",
          cmsver: normalizeCmsVersion(result.cmsver),
        };

        setImageServerConfig({
          website: userData.website,
          iTokenUpload: userData.iTokenUpload,
        });

        setUser(userData);
        setIsAuthenticated(true);

        localStorage.setItem("pmbh_user", JSON.stringify(userData));
        localStorage.setItem("pmbh_token", result.token);

        // Load permissions sau khi đăng nhập thành công
        await loadPermissions(userData);

        // Đăng nhập bình thường - không có cảnh báo
        return {
          success: true,
          expireWarning: false,
          expireDate: result.expireDate || "",
          daysRemaining: result.daysRemaining ?? 999,
          receiptId: result.receiptId,
        };
      } else {
        return {
          success: false,
          message: result.message || "Đăng nhập thất bại",
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error.message || "Đã xảy ra lỗi khi đăng nhập",
      };
    }
  };

  const logout = async () => {
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("pmbh_user") || "null");
    } catch (error) {
      console.warn("Error parsing user for server logout:", error);
    }

    if (storedUser?.taiKhoan && storedUser?.token) {
      await performLogout(
        storedUser.taiKhoan,
        storedUser.token,
        storedUser.deviceType,
      );
    }
    handleForcedLogout(null, true);
  };

  // Hàm hoàn tất đăng nhập sau khi người dùng bỏ qua cảnh báo sắp hết hạn
  const completeWarningLogin = async (loginData) => {
    try {
      const {
        userCode,
        manv,
        role,
        chiNhanh,
        counter,
        right,
        domain,
        method,
        token,
        deviceType,
        website,
        iTokenUpload,
        cmsver,
      } = loginData;

      // Set dynamic API config
      if (domain && method) {
        setDynamicApiConfig({ domain, method });
      }

      // Test service connection
      try {
        const serviceTest = await testServiceConnection();
        if (!serviceTest.success) {
          clearDynamicApiConfig();
          return {
            success: false,
            message:
              serviceTest.message || "Không thể kết nối đến máy chủ dịch vụ",
            error_code: "service_unavailable",
          };
        }
      } catch (testError) {
        console.error("Service connection test failed:", testError);
        clearDynamicApiConfig();
        return {
          success: false,
          message:
            "Không thể kết nối đến máy chủ dịch vụ. Vui lòng kiểm tra lại.",
          error_code: "service_connection_failed",
        };
      }

      const userData = {
        id: userCode,
        taiKhoan: userCode,
        hoTen: userCode,
        manv: manv || "",
        vaiTro: role || "user",
        email: "",
        token: token,
        deviceType: deviceType || "desktop",
        chiNhanh: chiNhanh,
        counter: counter,
        right: right,
        website: website || "",
        iTokenUpload: iTokenUpload || "",
        cmsver: normalizeCmsVersion(cmsver),
      };

      setImageServerConfig({
        website: userData.website,
        iTokenUpload: userData.iTokenUpload,
      });

      setUser(userData);
      setIsAuthenticated(true);

      localStorage.setItem("pmbh_user", JSON.stringify(userData));
      localStorage.setItem("pmbh_token", token);

      // Load permissions sau khi hoàn tất đăng nhập (trường hợp có cảnh báo)
      await loadPermissions(userData);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.message || "Đã xảy ra lỗi khi hoàn tất đăng nhập",
      };
    }
  };

  // Hàm kiểm tra quyền
  const hasPermission = useCallback(
    (moduleCode, actionName) => {
      // [DEVELOPMENT MODE] Luôn trả về true theo yêu cầu của Admin đang phát triển
      return true;

      /* 
      // Logic thực tế sau này khi triển khai phân quyền:
      if (!user || !user.permissions) return false;
      const modulePerms = user.permissions[moduleCode];
      return modulePerms && (modulePerms[actionName] === 1 || modulePerms[actionName] === "1");
      */
    },
    [user],
  );

  // Hàm load permissions từ server
  const loadPermissions = async (currentUser) => {
    if (!SHOULD_LOAD_USER_PERMISSIONS) {
      return;
    }

    try {
      const result = await loadUserPermissions();
      if (result && result.success) {
        setUser((prev) => ({
          ...prev,
          permissions: result.permissions,
          package: result.package,
        }));
      }
    } catch (error) {
      console.warn("Could not load permissions:", error);
    }
  };

  const hasFeature = useCallback(
    (featureName) => {
      const version = normalizeCmsVersion(user?.cmsver);
      if (CMS_V3_FEATURES.has(featureName)) {
        return version >= 3;
      }
      if (CMS_V2_FEATURES.has(featureName)) {
        return version === 2;
      }
      return false;
    },
    [user?.cmsver],
  );

  const supportsColumn = useCallback(
    (tableName, columnName) => {
      const version = normalizeCmsVersion(user?.cmsver);
      if (version !== 2) {
        return false;
      }
      return Boolean(CMS_V2_COLUMNS[tableName]?.has(columnName));
    },
    [user?.cmsver],
  );

  const changePassword = async (oldPassword, newPassword, confirmPassword) => {
    return await apiChangePassword(oldPassword, newPassword, confirmPassword);
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    logout,
    completeWarningLogin,
    hasPermission, // Export hàm kiểm tra quyền
    hasFeature,
    supportsColumn,
    loadPermissions,
    changePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <Modal
        open={sessionExpiredCountdown !== null}
        centered
        closable={false}
        keyboard={false}
        maskClosable={false}
        footer={null}
        title="Phiên đăng nhập đã kết thúc"
      >
        <p>Phiên đăng nhập đã kết thúc, vui lòng đăng nhập lại.</p>
        <p>Đang đăng xuất sau {sessionExpiredCountdown} giây...</p>
      </Modal>
    </AuthContext.Provider>
  );
};
