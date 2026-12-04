import type {Metadata} from "next";
import {getContent} from "@/lib/api";
import {JobExplorer} from "@/components/job-explorer";

export const metadata:Metadata={title:"Tuyển dụng"};
export default async function CareersPage(){const jobs=await getContent("JOB");return <><section className="page-hero"><div className="container"><div className="eyebrow">CƠ HỘI NGHỀ NGHIỆP</div><h1>Tuyển dụng</h1><p>Các vị trí đang mở được quản lý và cập nhật từ CMS.</p></div></section><section className="section"><JobExplorer items={jobs}/></section></>}
