import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { pickGhost, raceQuestions } from "@/server/races/service";
import { RaceTrack } from "./RaceTrack";

export const dynamic = "force-dynamic";

export default async function RaceRunPage() {
  const user = await requirePage("progress:self");
  const t = await getTranslations("races");
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: user.profileId! }, include: { publicPilot: true } });
  const [questions, ghost] = await Promise.all([raceQuestions(db, await getLocale()), pickGhost(db, profile.publicPilotId)]);
  if (questions.length < 2 || !ghost) {
    return (
      <div className="card space-y-3">
        <p>{t("notReady")}</p>
        <Link href="/pit/races" className="btn-ghost">← {t("back")}</Link>
      </div>
    );
  }
  return <RaceTrack questions={questions} ghost={ghost} me={{ callsign: profile.publicPilot.callsign, modelKey: profile.publicPilot.modelKey }} />;
}
