import axios from "axios";
import { getChangePasswordUrl } from "./url";
import { getAuthHeaders, authDebug, notifySessionExpired } from "./apiLogin";

export async function changePassword(oldPassword, newPassword, confirmPassword = null) {
  try {
    const headers = await getAuthHeaders();
    const changePasswordToken = process.env.REACT_APP_CHANGE_PASSWORD_TOKEN;
    if (!changePasswordToken) {
      throw new Error("REACT_APP_CHANGE_PASSWORD_TOKEN environment variable is required for changePassword");
    }

    headers["x-sof-user-token"] = changePasswordToken;
    delete headers["x-user-right"];
    if (authDebug && authDebug.cache) {
      headers["x-user-username"] ||= authDebug.cache.username || "";
      headers["x-user-token"] ||= authDebug.cache.token || "";
    }

    const payload = {
      method: "changepassword",
      oldpassword: oldPassword,
      newpassword: newPassword,
      confirmpassword: confirmPassword || newPassword,
    };
    const response = await axios.post(getChangePasswordUrl(), payload, { headers });
    return response.data;
  } catch (error) {
    console.error("Lỗi khi đổi mật khẩu:", error);
    if (error.response?.status === 401) {
      notifySessionExpired();
    }
    if (error.response && error.response.data) return error.response.data;
    throw error;
  }
}
