import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "src/data/site-content.json");
const apiBase = (process.env.API_BASE_URL || "http://127.0.0.1:8080").replace(/\/$/, "");
const routes = {
  MENU: "/site/menu",
  COMPANY: "/company",
  PAGE: "/site/pages",
  SERVICE: "/services",
  PROJECT: "/projects",
  EQUIPMENT: "/equipment",
  CERTIFICATE: "/certificates",
  PARTNER: "/partners",
  NEWS: "/news",
  JOB: "/jobs",
};

const snapshot = {};
for (const [type, route] of Object.entries(routes)) {
  const response = await fetch(`${apiBase}/api/v1${route}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`${type}: API trả HTTP ${response.status}; không ghi snapshot dở dang.`);
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error(`${type}: API không trả về danh sách.`);
  snapshot[type] = rows;
}

await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
const counts = Object.entries(snapshot).map(([type, rows]) => `${type}=${rows.length}`);
console.log(`Đã lưu snapshot dữ liệu public: ${output}`);
console.log(counts.join(" | "));
