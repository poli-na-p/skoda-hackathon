import { db } from "../db";

/** Topics in route order: mandatory first, then by priority, then by title. */
export async function topicOrder() {
  const docs = await db.document.findMany({ where: { archivedAt: null }, orderBy: [{ language: "asc" }], select: { groupKey: true, title: true, topic: true, mandatory: true, priority: true, language: true } });
  const groups = new Map<string, { groupKey: string; titles: string[]; topic: string; mandatory: boolean; priority: number; languages: string[] }>();
  for (const d of docs) {
    const g = groups.get(d.groupKey) ?? { groupKey: d.groupKey, titles: [], topic: d.topic, mandatory: d.mandatory, priority: d.priority, languages: [] };
    g.titles.push(d.title);
    g.languages.push(d.language);
    g.mandatory ||= d.mandatory;
    g.priority = Math.max(g.priority, d.priority);
    groups.set(d.groupKey, g);
  }
  return [...groups.values()].sort((a, b) => Number(b.mandatory) - Number(a.mandatory) || b.priority - a.priority || a.titles[0].localeCompare(b.titles[0]));
}
