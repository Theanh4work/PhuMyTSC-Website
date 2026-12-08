import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingActions } from "@/components/floating-actions";
import { getCompany, getMenu } from "@/lib/api";

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [menu, company] = await Promise.all([getMenu(), getCompany()]);
  return <><SiteHeader menu={menu} company={company} /><main>{children}</main><SiteFooter company={company} /><FloatingActions /></>;
}
