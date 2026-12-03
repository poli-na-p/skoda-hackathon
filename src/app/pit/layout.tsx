import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { requirePage } from "@/server/auth/session";

export default async function PilotLayout({ children }: { children: React.ReactNode }) {
  await requirePage("progress:self");
  const t = await getTranslations("nav");
  const items = [
    { href: "/pit", label: t("pitWall"), icon: "🏁" },
    { href: "/pit/missions", label: t("missions"), icon: "🗺️" },
    { href: "/pit/side-quests", label: t("sideQuests"), icon: "✨" },
    { href: "/pit/garage", label: t("garage"), icon: "🔧" },
    { href: "/pit/races", label: t("races"), icon: "🏎️" },
    { href: "/pit/leaderboard", label: t("leaderboard"), icon: "🏆" },
    { href: "/pit/reminders", label: t("reminders"), icon: "⏰" },
    { href: "/pit/profile", label: t("profile"), icon: "🪖" },
  ];
  return <AppShell home="/pit" items={items}>{children}</AppShell>;
}
