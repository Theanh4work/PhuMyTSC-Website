import type { Metadata } from "next";
import { ProjectExplorer } from "@/components/project-explorer";
import { getContent } from "@/lib/api";

export const metadata: Metadata = { title: "Dự án tiêu biểu" };
export default async function ProjectsPage() {
  const projects = await getContent("PROJECT");
  return <><section className="page-hero"><div className="container"><div className="eyebrow">KINH NGHIỆM DỰ ÁN</div><h1>Dự án tiêu biểu</h1><p>Thông tin dự án được hiển thị sau khi xác minh phạm vi công việc và quyền công bố.</p></div></section><section className="section"><ProjectExplorer items={projects} /></section></>;
}
