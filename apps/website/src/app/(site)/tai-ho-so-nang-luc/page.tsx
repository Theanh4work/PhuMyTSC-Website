import type {Metadata} from "next";
import Link from "next/link";
import {getContentBySlug} from "@/lib/api";
import {contentString} from "@/lib/types";

export const metadata:Metadata={title:"Tải hồ sơ năng lực"};
export default async function CapabilityProfilePage(){const profile=await getContentBySlug("PAGE","tai-ho-so-nang-luc");const fileUrl=contentString(profile,"fileUrl"),fileName=contentString(profile,"fileName"),updated=contentString(profile,"fileUpdatedAt");return <><section className="page-hero"><div className="container"><div className="eyebrow">TÀI LIỆU DOANH NGHIỆP</div><h1>Hồ sơ năng lực</h1><p>{profile?.summary||"Tải tài liệu đã được CMS phê duyệt."}</p></div></section><section className="section"><div className="container">{fileUrl?<div className="profile-download"><p>{fileName}{updated&&` · Cập nhật ${updated}`}</p><a className="button button-orange" href={fileUrl} target="_blank" rel="noreferrer">TẢI HỒ SƠ ↗</a></div>:<div className="empty-state">Chưa có PDF hồ sơ năng lực được phê duyệt để tải. <Link href="/lien-he">Liên hệ để nhận tài liệu.</Link></div>}</div></section></>}
