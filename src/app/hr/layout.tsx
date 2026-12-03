import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { requirePage } from "@/server/auth/session";

export default async function HrLayout({ children }: { children: React.ReactNode }) {
  await requirePage("content:read");
  const t = await getTranslations("nav");
  const items = [
    { href: "/hr", label: t("library"), icon: "📚" },
    { href: "/hr/upload", label: t("upload"), icon: "⬆️" },
    { href: "/hr/journeys", label: t("journeys"), icon: "🛣️" },
    { href: "/hr/challenges", label: t("challenges"), icon: "🎯" },
    { href: "/hr/stats", label: t("stats"), icon: "📊" },
    { href: "/hr/audit", label: t("audit"), icon: "🧾" },
  ];
  return <AppShell home="/hr" items={items} badge="HR">{children}</AppShell>;
}
