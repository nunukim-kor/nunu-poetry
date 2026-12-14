"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import RichTextToolbar from "@/app/admin/rich-text-toolbar";
import TitleFootnoteButton from "@/app/admin/title-footnote-button";

type Visibility = "public" | "private" | "book_only";
type ListPoem = { id: string; title: string; visibility: Visibility };
type EditorBook = { id?: string; title: string; slug: string; date?: string; description?: string; cover?: string; published: boolean; publishAt?: string; poemIds: string[]; bookOnlyPoemIds?: string[] };
type NewPoem = { key: number; title: string; body: string; bookOnly: boolean };

function localDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function BookEditor({ book, poems }: { book?: EditorBook; poems: ListPoem[] }) {
  const router = useRouter();
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const draftBodyRef = useRef<HTMLTextAreaElement>(null);
  const [title, setTitle] = useState(book?.title ?? "");
  const [slug, setSlug] = useState(book?.slug ?? "");
  const [date, setDate] = useState(book?.date ?? (!book ? new Date().toISOString().slice(0, 10) : ""));
  const [description, setDescription] = useState(book?.description ?? "");
  const [cover, setCover] = useState(book?.cover ?? "");
  const [published, setPublished] = useState(book?.published ?? false);
  const [publishAt, setPublishAt] = useState(localDateTime(book?.publishAt));
  const [poemIds, setPoemIds] = useState(book?.poemIds.filter((id) => poems.some((poem) => poem.id === id)) ?? []);
  const [bookOnlyPoemIds, setBookOnlyPoemIds] = useState(book?.bookOnlyPoemIds ?? []);
  const [newPoems, setNewPoems] = useState<NewPoem[]>([]);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftBookOnly, setDraftBookOnly] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const byId = new Map(poems.map((poem) => [poem.id, poem]));
  const available = poems.filter((poem) => !poemIds.includes(poem.id));

  function add(id: string) { if (id) setPoemIds((ids) => [...ids, id]); }
  function remove(id: string) { setPoemIds((ids) => ids.filter((item) => item !== id)); setBookOnlyPoemIds((ids) => ids.filter((item) => item !== id)); }
  function toggleBookOnly(id: string, checked: boolean) { setBookOnlyPoemIds((ids) => checked ? [...new Set([...ids, id])] : ids.filter((item) => item !== id)); }
  function move(index: number, offset: number) { setPoemIds((ids) => { const target = index + offset; if (target < 0 || target >= ids.length) return ids; const next = [...ids]; [next[index], next[target]] = [next[target], next[index]]; return next; }); }
  function addNewPoem() {
    if (!draftTitle.trim() || !draftBody.trim()) return setError("새 글의 제목과 본문을 입력해 주세요.");
    setNewPoems((items) => [...items, { key: Date.now(), title: draftTitle.trim(), body: draftBody, bookOnly: draftBookOnly }]);
    setDraftTitle(""); setDraftBody(""); setDraftBookOnly(false); setError("");
  }
  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    const response = await fetch(book?.id ? `/api/admin/books/${book.id}` : "/api/admin/books", {
      method: book?.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, slug, date: date || undefined, description: description || undefined, cover: cover || undefined, published, publishAt: publishAt ? new Date(publishAt).toISOString() : undefined, poemIds, bookOnlyPoemIds: bookOnlyPoemIds.filter((id) => poemIds.includes(id)), newPoems: newPoems.map((poem) => ({ title: poem.title, body: poem.body.split("\n"), bookOnly: poem.bookOnly })) })
    });
    setSaving(false);
    if (!response.ok) return setError((await response.json()).error ?? "저장할 수 없습니다.");
    router.replace("/admin/books"); router.refresh();
  }
  async function removeBook() {
    if (!book?.id || !confirm("이 책을 삭제할까요? 시는 삭제되지 않습니다.")) return;
    const response = await fetch(`/api/admin/books/${book.id}`, { method: "DELETE" });
    if (!response.ok) return setError("삭제할 수 없습니다.");
    router.replace("/admin/books"); router.refresh();
  }

  return <form onSubmit={save} className="max-w-[680px]">
    <label className="block text-xs" htmlFor="book-title">제목</label><input id="book-title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2 w-full border-b border-neutral-300 bg-transparent py-2 text-lg" required maxLength={180} />
    <TitleFootnoteButton title={title} body={description} onTitleChange={setTitle} onBodyChange={setDescription} />
    <label className="mt-8 block text-xs" htmlFor="book-slug">slug</label><input id="book-slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="first-book" className="mt-2 w-full border-b border-neutral-300 bg-transparent py-2" required />
    <label className="mt-8 block text-xs" htmlFor="book-date">발표일</label><input id="book-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-2 border-b border-neutral-300 bg-transparent py-2" />
    <p className="mt-2 text-xs text-neutral-500">홈에는 발표일이 가장 최근인 시 또는 시집이 자동으로 표시됩니다.</p>
    <label className="mt-8 block text-xs" htmlFor="book-description">설명 (선택)</label><RichTextToolbar textareaRef={descriptionRef} value={description} onChange={setDescription} colorInputId="book-description-color" /><textarea ref={descriptionRef} id="book-description" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-2 min-h-28 w-full resize-y border border-neutral-300 bg-transparent p-3" maxLength={4000} />
    <label className="mt-8 block text-xs" htmlFor="book-cover">표지 이미지 경로 (선택)</label><input id="book-cover" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="/covers/book.jpg" className="mt-2 w-full border-b border-neutral-300 bg-transparent py-2" />
    <fieldset className="mt-12"><legend className="text-xs">기존 작품 추가 및 순서</legend>
      {poemIds.length ? <ol className="mt-4">{poemIds.map((id, index) => <li key={id} className="border-b border-neutral-100 py-3"><div className="flex items-center justify-between gap-5"><span><span className="mr-4 text-xs text-neutral-400">{index + 1}</span>{byId.get(id)?.title}</span><span className="flex gap-4 text-xs"><button type="button" onClick={() => move(index, -1)} disabled={index === 0}>위</button><button type="button" onClick={() => move(index, 1)} disabled={index === poemIds.length - 1}>아래</button><button type="button" onClick={() => remove(id)} className="text-neutral-500">제외</button></span></div><label className="ml-8 mt-2 flex items-center gap-2 text-xs text-neutral-500"><input type="checkbox" checked={bookOnlyPoemIds.includes(id)} onChange={(e) => toggleBookOnly(id, e.target.checked)} />Books에서만 공개</label></li>)}</ol> : <p className="mt-4 text-sm text-neutral-500">선택된 기존 작품이 없습니다.</p>}
      <label className="mt-6 block text-xs" htmlFor="add-poem">기존 작품 선택</label><select id="add-poem" value="" onChange={(e) => add(e.target.value)} className="mt-2 w-full border-b border-neutral-300 bg-transparent py-2"><option value="">작품 선택</option>{available.map((poem) => <option key={poem.id} value={poem.id}>{poem.title}</option>)}</select>
    </fieldset>
    <fieldset className="mt-12 border-t border-neutral-200 pt-10"><legend className="text-xs">새 글 작성</legend><p className="mt-2 text-xs text-neutral-500">작가의 말·해설처럼 시집 안에서만 읽을 글은 ‘Books에서만 공개’를 선택하세요.</p>
      <label className="mt-6 block text-xs" htmlFor="new-poem-title">제목</label><input id="new-poem-title" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} className="mt-2 w-full border-b border-neutral-300 bg-transparent py-2" maxLength={180} />
      <TitleFootnoteButton title={draftTitle} body={draftBody} onTitleChange={setDraftTitle} onBodyChange={setDraftBody} />
      <label className="mt-6 block text-xs" htmlFor="new-poem-body">본문</label><RichTextToolbar textareaRef={draftBodyRef} value={draftBody} onChange={setDraftBody} colorInputId="new-book-poem-color" allowCenteredBox /><textarea ref={draftBodyRef} id="new-poem-body" value={draftBody} onChange={(e) => setDraftBody(e.target.value)} className="book-type mt-2 min-h-52 w-full resize-y border border-neutral-300 bg-transparent p-3 leading-[2]" maxLength={20000} />
      <label className="mt-4 flex items-center gap-2 text-xs"><input type="checkbox" checked={draftBookOnly} onChange={(e) => setDraftBookOnly(e.target.checked)} />Books에서만 공개</label>
      <button type="button" onClick={addNewPoem} className="mt-4 text-xs underline underline-offset-4">책 마지막에 추가</button>
      {newPoems.length > 0 && <ol className="mt-6">{newPoems.map((poem, index) => <li key={poem.key} className="flex justify-between border-b border-neutral-100 py-3"><span><span className="mr-4 text-xs text-neutral-400">{poemIds.length + index + 1}</span>{poem.title}{poem.bookOnly && <span className="ml-3 text-xs text-neutral-400">Books 전용</span>}</span><button type="button" onClick={() => setNewPoems((items) => items.filter((item) => item.key !== poem.key))} className="text-xs text-neutral-500">제외</button></li>)}</ol>}
    </fieldset>
    <label className="mt-10 flex items-center gap-2 text-xs"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />공개</label>
    <label className="mt-6 block text-xs" htmlFor="book-publish-at">공개 예정 일시 <span className="text-neutral-400">(선택)</span></label><input id="book-publish-at" type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} className="mt-2 border-b border-neutral-300 bg-transparent py-2" />
    <p className="mt-2 text-xs text-neutral-500">‘공개’를 체크하고 미래 시각을 지정하면 그 시각부터 시집과 새 수록 시가 자동으로 공개됩니다.</p>
    <div className="mt-10 flex gap-7"><button disabled={saving} className="underline underline-offset-4 disabled:text-neutral-400">{saving ? "저장 중" : "저장"}</button>{book?.id && <button type="button" onClick={removeBook} className="text-xs text-neutral-500 underline underline-offset-4">책 삭제</button>}</div>{error && <p className="mt-5 text-xs text-red-700" role="alert">{error}</p>}
  </form>;
}
