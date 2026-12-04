import axios from "axios";

const api = axios.create({ baseURL: process.env.REACT_APP_API_BASE_URL || "", withCredentials: true, headers: { "Content-Type": "application/json" } });

function cookie(name) {
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.substring(name.length + 1)) : "";
}

export async function prepareCsrf() {
  const { data } = await api.get("/api/v1/auth/csrf");
  api.defaults.headers.common[data.headerName || "X-XSRF-TOKEN"] = data.token || cookie("XSRF-TOKEN");
  return data.token || cookie("XSRF-TOKEN");
}

export function siteAdminApi() {
  api.defaults.headers.common["X-XSRF-TOKEN"] = cookie("XSRF-TOKEN");
  return api;
}
