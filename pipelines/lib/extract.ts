import { readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import mammoth from "mammoth";

/** A piece of extracted text with a human-readable location (slide, page, …). */
export type Segment = { text: string; locator: string; sourceFile: string };

export const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".pptx", ".md", ".txt"];

export function isSupported(file: string): boolean {
  return SUPPORTED_EXTENSIONS.includes(path.extname(file).toLowerCase());
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
}

export function cleanText(s: string): string {
  return s
    .replace(/ /g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Text of one PPTX slide or notes XML: paragraphs become lines. */
function pptxXmlText(xml: string): string {
  return xml
    .split(/<\/a:p>/)
    .map((p) => [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decodeXml(m[1])).join(""))
    .filter((l) => l.trim())
    .join("\n");
}

async function extractPptx(buf: Buffer, sourceFile: string): Promise<Segment[]> {
  const zip = await JSZip.loadAsync(buf);
  const slides = Object.keys(zip.files)
    .map((n) => n.match(/^ppt\/slides\/slide(\d+)\.xml$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b);
  const out: Segment[] = [];
  for (const n of slides) {
    let text = pptxXmlText(await zip.file(`ppt/slides/slide${n}.xml`)!.async("string"));
    const notes = zip.file(`ppt/notesSlides/notesSlide${n}.xml`);
    if (notes) {
      const nt = pptxXmlText(await notes.async("string")).replace(/^\d+$/gm, "").trim();
      if (nt) text += `\n${nt}`;
    }
    text = cleanText(text);
    if (text) out.push({ text, locator: `slide ${n}`, sourceFile });
  }
  return out;
}

async function extractDocx(buf: Buffer, sourceFile: string): Promise<Segment[]> {
  const { value } = await mammoth.extractRawText({ buffer: buf });
  const text = cleanText(value);
  // Split on "Slide N:" markers used in commentary documents, else on blank lines.
  const parts = text.split(/\n(?=(?:Slide|Snímek)\s*\d+\s*:)/i);
  return parts
    .map((t, i) => {
      const m = t.match(/^(?:Slide|Snímek)\s*(\d+)/i);
      return { text: cleanText(t), locator: m ? `slide ${m[1]} commentary` : `section ${i + 1}`, sourceFile };
    })
    .filter((s) => s.text);
}

async function extractPdf(buf: Buffer, sourceFile: string): Promise<Segment[]> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return (text as string[])
    .map((t, i) => ({ text: cleanText(t), locator: `page ${i + 1}`, sourceFile }))
    .filter((s) => s.text.length > 20);
}

/** Extracts text segments from a PDF, DOCX, PPTX, MD or TXT buffer. */
export async function extractBuffer(buf: Buffer, fileName: string): Promise<Segment[]> {
  const ext = path.extname(fileName).toLowerCase();
  const sourceFile = path.basename(fileName);
  switch (ext) {
    case ".pptx":
      return extractPptx(buf, sourceFile);
    case ".docx":
      return extractDocx(buf, sourceFile);
    case ".pdf":
      return extractPdf(buf, sourceFile);
    case ".md":
    case ".txt":
      return cleanText(buf.toString("utf8"))
        .split(/\n(?=#)|\n\n/)
        .map((t, i) => ({ text: cleanText(t), locator: `section ${i + 1}`, sourceFile }))
        .filter((s) => s.text);
    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }
}

export async function extractFile(filePath: string): Promise<Segment[]> {
  return extractBuffer(await readFile(filePath), filePath);
}

/** Rough language detection for EN vs CS from diacritics and common words. */
export function detectLanguage(text: string): "en" | "cs" {
  const sample = text.slice(0, 5000).toLowerCase();
  const diacritics = (sample.match(/[áčďéěíňóřšťúůýž]/g) ?? []).length;
  const csWords = (sample.match(/\b(a|je|se|na|že|pro|jsou|nebo|také|který|která)\b/g) ?? []).length;
  const enWords = (sample.match(/\b(the|and|is|are|of|to|with|for|that|your)\b/g) ?? []).length;
  return diacritics / Math.max(sample.length, 1) > 0.01 || csWords > enWords ? "cs" : "en";
}
