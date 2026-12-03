import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { pickGhost } from "@/server/races/service";
import { RaceTrack } from "./RaceTrack";

export const dynamic = "force-dynamic";

export default async function RaceRunPage() {
  const user = await requirePage("progress:self");
  const t = await getTranslations("races");
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: user.profileId! }, include: { publicPilot: true } });
  const ghost = await pickGhost(db, profile.publicPilotId);
  if (!ghost) {
    return (
      <div className="card space-y-3">
        <p>{t("notReady")}</p>
        <Link href="/pit/races" className="btn-ghost">← {t("back")}</Link>
      </div>
    );
  }
  return <RaceTrack ghost={ghost} me={{ callsign: profile.publicPilot.callsign, modelKey: profile.publicPilot.modelKey, carClass: profile.publicPilot.carClass }} />;
}
