import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PersonnelGroupSection } from "@/components/personnel-group-section";
import { personnel, personnelGroups } from "@/data/personnel";

const pageTitle = "Đội ngũ lãnh đạo & Cơ cấu tổ chức";
const pageDescription = "Tìm hiểu đội ngũ lãnh đạo, quản lý chuyên môn và cơ cấu tổ chức của Công ty CP Xây dựng DV-TM Phú Mỹ trong lĩnh vực khảo sát địa chất, địa kỹ thuật và xây dựng.";

export const metadata: Metadata = {
  title: { absolute: "Đội ngũ lãnh đạo & Cơ cấu tổ chức | Phú Mỹ" },
  description: pageDescription,
  alternates: { canonical: "/gioi-thieu/doi-ngu-nhan-su" },
  openGraph: { title: "Đội ngũ lãnh đạo & Cơ cấu tổ chức | Phú Mỹ", description: pageDescription, url: "/gioi-thieu/doi-ngu-nhan-su", type: "website" },
};

const humanResourceStats = [
  { value: "11", label: "Nhân sự chủ chốt được giới thiệu" },
  { value: "07", label: "Đội kỹ thuật chuyên môn" },
  { value: "04", label: "Đội kỹ thuật khoan địa chất" },
  { value: "03", label: "Đội kỹ thuật thi công" },
  { value: "36", label: "Công nhân kỹ thuật thuộc các đội" },
];

export default function PersonnelPage() {
  return <div className="team-page">
    <section className="team-hero">
      <Image className="team-hero-image" src="/social-preview-fieldwork.jpg" alt="Đội ngũ khảo sát địa chất Phú Mỹ làm việc tại hiện trường" fill priority sizes="100vw" />
      <div className="team-hero-overlay" aria-hidden="true" />
      <div className="container team-hero-content">
        <nav className="team-breadcrumb" aria-label="Breadcrumb"><ol>
          <li><Link href="/">Trang chủ</Link></li><li><Link href="/gioi-thieu">Giới thiệu</Link></li><li aria-current="page">Đội ngũ nhân sự</li>
        </ol></nav>
        <p className="eyebrow">OUR PEOPLE &amp; ORGANIZATION</p>
        <h1>{pageTitle}</h1>
        <p className="team-hero-description">Nền tảng chuyên môn vững chắc, năng lực quản lý chuyên nghiệp và tinh thần trách nhiệm là những giá trị cốt lõi tạo nên sức mạnh của Phú Mỹ.</p>
        <div className="team-hero-actions">
          <a className="button button-orange" href="#executive-leadership">Khám phá đội ngũ</a>
          <Link className="team-hero-secondary" href="/gioi-thieu/so-do-to-chuc">Xem sơ đồ tổ chức <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <span className="team-hero-index" aria-hidden="true">PHU MY TSC / PEOPLE</span>
    </section>

    <section className="team-introduction section" aria-labelledby="team-introduction-title">
      <div className="container team-introduction-grid">
        <div><p className="eyebrow">OUR PEOPLE</p><h2 id="team-introduction-title">Con người là nền tảng của sự phát triển</h2></div>
        <div className="team-introduction-copy">
          <p>Công ty CP Xây dựng DV-TM Phú Mỹ quy tụ đội ngũ lãnh đạo, chuyên gia và kỹ sư được đào tạo chuyên sâu trong các lĩnh vực địa chất công trình, địa kỹ thuật, trắc địa, quy hoạch dự án, thí nghiệm và xây dựng.</p>
          <p>Với nền tảng chuyên môn vững chắc, năng lực quản lý và tinh thần trách nhiệm cao, đội ngũ nhân sự chủ chốt của Phú Mỹ hướng đến việc cung cấp các giải pháp kỹ thuật chất lượng, đáp ứng yêu cầu của khách hàng và chủ đầu tư trong từng công trình.</p>
          <p>Chúng tôi xác định con người là nền tảng cốt lõi cho sự phát triển, đồng thời không ngừng nâng cao năng lực chuyên môn, chất lượng quản lý và hiệu quả triển khai dự án.</p>
        </div>
      </div>
    </section>

    {personnelGroups.map((group) => <PersonnelGroupSection
      key={group.id}
      id={group.id === "executive" ? "executive-leadership" : group.id === "hanoi-office" ? "hanoi-office" : "department-management"}
      title={group.title}
      englishTitle={group.englishTitle}
      description={group.description}
      groupId={group.id}
      people={personnel.filter((person) => person.groupId === group.id).sort((left, right) => left.displayOrder - right.displayOrder)}
      featured={group.id === "executive"}
    />)}

    <section className="team-capacity-section" aria-labelledby="team-capacity-title">
      <div className="container">
        <div className="team-capacity-heading"><p className="eyebrow">HUMAN RESOURCE CAPACITY</p><h2 id="team-capacity-title">Nguồn lực tạo nên chất lượng công trình</h2></div>
        <div className="team-capacity-grid">{humanResourceStats.map((stat) => <article className="team-capacity-item" key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></article>)}</div>
      </div>
    </section>

    <section className="team-contact-cta section">
      <div className="container team-contact-cta-inner">
        <div><p className="eyebrow">CÙNG PHÚ MỸ TSC</p><h2>Đồng hành cùng sự thành công của bạn</h2><p>Với đội ngũ nhân sự chuyên môn và hệ thống quản lý bài bản, Phú Mỹ sẵn sàng đồng hành cùng khách hàng và chủ đầu tư trong quá trình khảo sát, tư vấn và triển khai công trình.</p></div>
        <div className="team-contact-cta-actions"><Link className="button button-orange" href="/lien-he">Liên hệ với chúng tôi <span aria-hidden="true">↗</span></Link><Link className="team-cta-project-link" href="/du-an">Khám phá các dự án <span aria-hidden="true">↗</span></Link></div>
      </div>
    </section>
  </div>;
}
