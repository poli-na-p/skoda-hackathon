import groups from "@config/document-groups.json";

type Titles = Partial<Record<string, string>>;
const titles = new Map<string, Titles>(groups.groups.map((g) => [g.key, g.title as Titles]));

/**
 * Topic title in the reader's language, from config/document-groups.json.
 * Used when a topic's content exists only in another language, so the
 * topic name still matches the UI language. Falls back to the stored title.
 */
export function topicTitle(groupKey: string, locale: string, fallback: string): string {
  return titles.get(groupKey)?.[locale] ?? fallback;
}
