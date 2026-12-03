// Dev helper: prints extracted text stats for every file in data/raw.
import { readdirSync } from "node:fs";
import path from "node:path";
import { detectLanguage, extractFile, isSupported } from "../pipelines/lib/extract";

const dir = path.resolve("data/raw");
const full = process.argv.includes("--full");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
(async () => {
for (const f of readdirSync(dir).sort()) {
  if (!isSupported(f) || (only && !f.includes(only))) continue;
  const segs = await extractFile(path.join(dir, f));
  const text = segs.map((s) => s.text).join("\n");
  console.log(`\n### ${f} | segs=${segs.length} chars=${text.length} lang=${detectLanguage(text)}`);
  console.log(full ? segs.map((s) => `[${s.locator}] ${s.text}`).join("\n") : text.slice(0, 300).replace(/\n/g, " / "));
}
})();
