import "server-only";
import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { shouldDeleteDetachedBookPoem } from "@/lib/poem-ownership";

export type PoemVisibility = "public" | "private" | "book_only";
export type Poem = { id: string; title: string; date: string; visibility: PoemVisibility; body: string[]; coverImage?: string; publishAt?: string; originBookId?: string; independentlyPublished?: boolean; blankPage?: boolean; hideTitle?: boolean; manualPageBreaks?: number[]; continuous?: boolean; published?: boolean };
type LegacyPoemVisibility = PoemVisibility | "poems_and_books" | "book_only";
type StoredPoem = Omit<Poem, "visibility"> & { visibility?: LegacyPoemVisibility };
const file = path.join(process.cwd(), "data", "poems.json");
const today = () => new Date().toISOString().slice(0, 10);
const normalize = (poem: StoredPoem): Poem => ({ ...poem, visibility: poem.visibility === "public" || poem.visibility === "poems_and_books" ? "public" : poem.visibility === "book_only" ? "book_only" : "private", independentlyPublished: poem.independentlyPublished ?? !poem.originBookId });
async function read(): Promise<Poem[]> { return (JSON.parse(await fs.readFile(file, "utf8")) as StoredPoem[]).map(normalize); }
async function write(poems: Poem[]) { const stored = poems.map((poem) => { const item = { ...poem }; delete item.published; return item; }); await fs.writeFile(file, JSON.stringify(stored, null, 2) + "\n", "utf8"); }
const ordered = (poems: Poem[]) => [...poems].sort((a, b) => b.date.localeCompare(a.date));
export function isPoemPublished(poem: Poem, now = Date.now()) { if (poem.visibility !== "public") return false; if (!poem.publishAt) return true; const publishTime = Date.parse(poem.publishAt); return Number.isFinite(publishTime) && publishTime <= now; }
export async function latestPoem() { return ordered((await read()).filter((poem) => isPoemPublished(poem)))[0]; }
export async function publishedPoems() { return ordered((await read()).filter((poem) => isPoemPublished(poem))); }
export async function publishedPoem(id: string) { return (await read()).find((poem) => poem.id === id && isPoemPublished(poem)); }
export async function bookVisiblePoems() { return (await read()).filter((poem) => isPoemPublished(poem) || poem.visibility === "book_only"); }
export async function previousPoem(poem: Poem) { const poems = await publishedPoems(); return poems[poems.findIndex((item) => item.id === poem.id) + 1]; }
export async function adminPoems() { return ordered(await read()); }
export async function adminPoem(id: string) { return (await read()).find((poem) => poem.id === id); }
export async function savePoem(input: Omit<Poem, "id" | "date" | "published" | "originBookId" | "independentlyPublished"> & { id?: string; date?: string }, options: { originBookId?: string; independent?: boolean } = {}) { const poems = await read(); const current = input.id ? poems.find((poem) => poem.id === input.id) : undefined; const coverImage = input.coverImage === undefined ? current?.coverImage : input.coverImage.trim() || undefined; const publishAt = input.publishAt === undefined ? current?.publishAt : input.publishAt.trim() || undefined; const poem: Poem = { id: input.id ?? randomUUID(), title: input.title, body: input.body, visibility: input.visibility, date: input.date ?? current?.date ?? today(), coverImage, publishAt, originBookId: current?.originBookId ?? options.originBookId, independentlyPublished: options.independent ?? current?.independentlyPublished ?? !options.originBookId, blankPage: input.blankPage ?? current?.blankPage, hideTitle: input.hideTitle ?? current?.hideTitle, manualPageBreaks: input.manualPageBreaks ?? current?.manualPageBreaks, continuous: input.continuous ?? current?.continuous }; if (current) Object.assign(current, poem); else poems.push(poem); await write(poems); return poem; }
export async function publishPoems(ids: string[], publishAt?: string) { const poems = await read(); const selected = new Set(ids); for (const poem of poems) if (selected.has(poem.id)) { poem.visibility = "public"; poem.publishAt = publishAt; } await write(poems); }
export async function setPoemVisibilities(bookOnlyIds: string[], publicIds: string[]) { const poems = await read(); const bookOnly = new Set(bookOnlyIds); const publiclyVisible = new Set(publicIds); for (const poem of poems) { if (bookOnly.has(poem.id)) poem.visibility = "book_only"; else if (publiclyVisible.has(poem.id) && poem.visibility === "book_only") poem.visibility = "public"; } await write(poems); }
export async function removePoem(id: string) { await write((await read()).filter((poem) => poem.id !== id)); }
export async function removePoems(ids: string[]) { const poems = await read(); const selected = new Set(ids); const remaining = poems.filter((poem) => !selected.has(poem.id)); await write(remaining); return poems.length - remaining.length; }
export async function removeUnreferencedBookPoems(ids: string[], referencedIds: Set<string>) { const poems = await read(); const candidates = new Set(ids); const remaining = poems.filter((poem) => !candidates.has(poem.id) || !shouldDeleteDetachedBookPoem(poem, referencedIds)); await write(remaining); return poems.length - remaining.length; }
