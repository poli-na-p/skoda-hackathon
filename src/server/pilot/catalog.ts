import type { Mission, PilotProfile, PrismaClient, Document } from "@prisma/client";
import { topicTitle } from "@/lib/topics";

export type SlotView = {
  slotKey: string;
  mission: Mission & { document: Pick<Document, "id" | "title" | "topic" | "mandatory" | "priority" | "groupKey" | "language"> };
  minutes: number;
  mandatory: boolean;
  priority: number;
  roleMatch: number;
  order: number;
  completed: boolean;
};

type ProfileLike = Pick<PilotProfile, "id" | "department" | "roleTag" | "journeyId">;

/**
 * All published missions a pilot can see, one per slot, in the best language:
 * the pilot's language if that version exists, otherwise the source language.
 * Documents tagged for other departments or roles are filtered out.
 */
export async function getPilotCatalog(db: PrismaClient, profile: ProfileLike, locale: string) {
  const [missions, done, journeyItems] = await Promise.all([
    db.mission.findMany({
      where: { status: "PUBLISHED", document: { status: { not: "ARCHIVED" } } },
      include: { document: { select: { id: true, title: true, topic: true, mandatory: true, priority: true, groupKey: true, language: true, departments: true, roles: true } } },
      orderBy: [{ order: "asc" }],
    }),
    db.missionProgress.findMany({ where: { profileId: profile.id }, select: { slotKey: true } }),
    profile.journeyId ? db.journeyItem.findMany({ where: { journeyId: profile.journeyId } }) : Promise.resolve([]),
  ]);
  const completed = new Set(done.map((d) => d.slotKey));
  const journeyOrder = new Map(journeyItems.map((j) => [j.slotKey, j.order]));
  const completedGroups = new Set([...completed].map((k) => k.split(":")[0]));

  const bySlot = new Map<string, (typeof missions)[number]>();
  for (const m of missions) {
    const d = m.document;
    if (d.departments.length && (!profile.department || !d.departments.includes(profile.department))) continue;
    if (d.roles.length && (!profile.roleTag || !d.roles.includes(profile.roleTag))) continue;
    // "What changed" quests only matter to pilots who did the old version.
    if (m.isChangeQuest && !completedGroups.has(d.groupKey)) continue;
    const cur = bySlot.get(m.slotKey);
    if (!cur || (cur.language !== locale && m.language === locale)) bySlot.set(m.slotKey, m);
  }

  const slots: SlotView[] = [...bySlot.values()].map((raw) => {
    // Topic name always in the pilot's language, even if the content is not.
    const m = { ...raw, document: { ...raw.document, title: topicTitle(raw.document.groupKey, locale, raw.document.title) } };
    const d = m.document;
    const roleMatch = (d.departments.length && profile.department && d.departments.includes(profile.department) ? 1 : 0) + (d.roles.length && profile.roleTag && d.roles.includes(profile.roleTag) ? 1 : 0);
    return {
      slotKey: m.slotKey,
      mission: m,
      minutes: m.estOverride ?? m.estMinutes,
      mandatory: d.mandatory,
      priority: d.priority,
      roleMatch,
      order: journeyOrder.get(m.slotKey) ?? 10_000 + m.order,
      completed: completed.has(m.slotKey),
    };
  });
  const isMain = (s: SlotView) => s.mission.kind === "MAIN" && (journeyOrder.size === 0 || journeyOrder.has(s.slotKey));
  return {
    main: slots.filter(isMain).sort((a, b) => a.order - b.order),
    side: slots.filter((s) => !isMain(s)),
    completed,
  };
}
