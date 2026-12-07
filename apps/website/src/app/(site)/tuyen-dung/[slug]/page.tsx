import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContentBody } from "@/components/content-body";
import { JobApplicationForm } from "@/components/job-application-form";
import { getContentBySlug, getStaticContentParams } from "@/lib/api";
import { contentString } from "@/lib/types";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getStaticContentParams("JOB");
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getContentBySlug("JOB", slug);
  return { title: item?.title || "Tuyển dụng" };
}

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getContentBySlug("JOB", slug);
  if (!item) notFound();

  return <>
    <section className="page-hero">
      <div className="container">
        <div className="eyebrow">{contentString(item, "department")} {contentString(item, "location") && ` · ${contentString(item, "location")}`}</div>
        <h1>{item.title}</h1>
        {item.summary && <p>{item.summary}</p>}
      </div>
    </section>
    <section className="section">
      <div className="container contact-layout">
        <div>
          {contentString(item, "imageUrl") && <figure className="job-detail-poster">
            <Image src={contentString(item, "imageUrl")} alt={`Thông tin tuyển dụng ${item.title}`} width={854} height={1280} unoptimized />
            <figcaption>Thông tin tuyển dụng · Phú Mỹ TSC</figcaption>
          </figure>}
          <dl className="project-facts">
            {contentString(item, "employmentType") && <><dt>Hình thức</dt><dd>{contentString(item, "employmentType")}</dd></>}
            {contentString(item, "quantity") && <><dt>Số lượng</dt><dd>{contentString(item, "quantity")} vị trí</dd></>}
            {contentString(item, "salary") && <><dt>Mức lương</dt><dd>{contentString(item, "salary")}</dd></>}
            {contentString(item, "otherIncome") && <><dt>Thu nhập khác</dt><dd>{contentString(item, "otherIncome")}</dd></>}
            {contentString(item, "deadline") && <><dt>Hạn ứng tuyển</dt><dd>{contentString(item, "deadline")}</dd></>}
          </dl>
          <ContentBody html={contentString(item, "description")} />
          <h2>Yêu cầu</h2>
          <ContentBody html={contentString(item, "requirements")} />
          <h2>Quyền lợi</h2>
          <ContentBody html={contentString(item, "benefits")} />
          {contentString(item, "contactPhone") && <p className="job-contact">
            Liên hệ tuyển dụng: <strong>{contentString(item, "contactName")}</strong> ·{" "}
            <a href={`tel:${contentString(item, "contactPhone").replace(/[^+\d]/g, "")}`}>{contentString(item, "contactPhone")}</a>
          </p>}
        </div>
        <JobApplicationForm jobSlug={item.slug} />
      </div>
    </section>
  </>;
}
