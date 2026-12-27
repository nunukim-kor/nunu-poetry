import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PoemReader from "@/app/poem-reader";
import { plainRichText } from "@/app/rich-text";
import { adminBook } from "@/lib/books";
import { adminPoems } from "@/lib/poems";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "nunupoetry - book preview",
  robots: { index: false, follow: false },
};

export default async function AdminBookPoemPreviewPage({ params }: { params: Promise<{ id: string; poemId: string }> }) {
  const { id, poemId } = await params;
  const [book, poems] = await Promise.all([adminBook(id), adminPoems()]);
  if (!book) notFound();
  const byId = new Map(poems.map((poem) => [poem.id, poem]));
  const orderedPoems = book.poemIds.map((itemId) => byId.get(itemId)).filter((poem) => poem !== undefined);
  const index = orderedPoems.findIndex((poem) => poem.id === poemId);
  if (index < 0) notFound();
  const poem = orderedPoems[index];
  const previous = orderedPoems[index - 1];
  const next = orderedPoems[index + 1];

  return <main id="main-content" tabIndex={-1} className="page pt-16 pb-32">
    <div className="mb-8 flex max-w-[680px] items-center justify-between gap-6 text-xs text-neutral-500">
      <Link href={`/admin/books/${book.id}/preview`}>수록 시집 · {plainRichText(book.title)}</Link>
      <span>관리자 시집 미리보기</span>
    </div>
    <PoemReader title={poem.title} lines={poem.body} blank={poem.blankPage} hideTitle={poem.hideTitle} manualPageBreaks={poem.manualPageBreaks} continuous={poem.continuous} previousNavigation={previous
      ? <Link href={`/admin/books/${book.id}/preview/${previous.id}`} aria-label={`이전 시: ${plainRichText(previous.title)}`} data-poem-previous>이전 시</Link>
      : null} finalNavigation={next
      ? <Link href={`/admin/books/${book.id}/preview/${next.id}`} aria-label={`다음 시: ${plainRichText(next.title)}`} data-poem-next>다음 시</Link>
      : <Link href={`/admin/books/${book.id}/preview`}>시집으로 돌아가기</Link>} />
  </main>;
}
