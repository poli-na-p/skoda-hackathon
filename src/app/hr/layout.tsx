import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { requirePage } from "@/server/auth/session";

export default async function HrLayout({ children }: { children: React.ReactNode }) {
  await requirePage("content:read");
  const t = await getTranslations();
  const items = [
    { href: "/hr", label: t("nav.documents"), icon: "📄" },
    { href: "/hr/journeys", label: t("nav.routes"), icon: "🛣️" },
    { href: "/hr/challenges", label: t("nav.missionsParts"), icon: "🔩" },
    { href: "/hr/stats", label: t("nav.analytics"), icon: "📊" },
  ];
  return <AppShell home="/hr" items={items} badge={t("pitstop.brand")}>{children}</AppShell>;
}
