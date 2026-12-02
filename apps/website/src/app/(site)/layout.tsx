import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getMenu } from "@/lib/api";

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const menu = await getMenu();
  return <><SiteHeader menu={menu} /><main>{children}</main><SiteFooter /></>;
}
