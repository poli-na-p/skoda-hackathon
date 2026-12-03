import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session";
import { getNotes, type Note } from "@/server/notifications";
import { NotificationPopover, type RenderedNote } from "./NotificationPopover";

/** Server part: loads the user's notes and renders their text in the user's language. */
export async function NotificationTray() {
  const user = await getSessionUser();
  if (!user) return null;
  const t = await getTranslations("notes");
  const format = await getFormatter();
  const notes = await getNotes(user, await getLocale());
  const render = (n: Note): RenderedNote => ({
    tone: n.tone,
    href: n.href,
    text: t(n.key, { ...n.values, date: typeof n.values.date === "string" ? format.dateTime(new Date(n.values.date), { day: "numeric", month: "numeric" }) : "" }),
  });
  return <NotificationPopover notes={notes.map(render)} label={t("title")} empty={t("empty")} />;
}
