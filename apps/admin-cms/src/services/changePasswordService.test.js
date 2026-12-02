import axios from "axios";
import { changePassword } from "./changePasswordService";
import { getAuthHeaders } from "./apiLogin";

jest.mock("axios");
jest.mock("./apiLogin", () => ({
  getAuthHeaders: jest.fn(),
}));

describe("changePassword", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAuthHeaders.mockResolvedValue({
      "X-Sof-User-Token": "services-token",
      "x-user-username": "user01",
      "x-user-token": "session-token",
      "x-user-right": "user-right",
    });
    axios.post.mockResolvedValue({ data: { success: true } });
  });

  it("calls the centralized change-password API with CARE-compatible request data", async () => {
    await changePassword("old-pass", "New-pass1!", "New-pass1!");

    expect(axios.post).toHaveBeenCalledWith(
      "https://login.sof.com.vn/changepassword.sof.vn/index.php",
      {
        method: "changepassword",
        oldpassword: "old-pass",
        newpassword: "New-pass1!",
        confirmpassword: "New-pass1!",
      },
      {
        headers: {
        "X-Sof-User-Token": "services-token",
        "x-sof-user-token": "change-password-token",
          "x-user-username": "user01",
          "x-user-token": "session-token",
        },
      },
    );
  });
});
