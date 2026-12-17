import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookDescription from "@/app/books/book-description";
import { plainRichText } from "@/app/rich-text";
import { adminBook } from "@/lib/books";
import { adminPoems } from "@/lib/poems";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "nunupoetry - book preview",
  robots: { index: false, follow: false },
};

export default async function AdminBookPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const [book, poems] = await Promise.all([adminBook(id), adminPoems()]);
  if (!book) notFound();
  const byId = new Map(poems.map((poem) => [poem.id, poem]));
  const orderedPoems = book.poemIds.map((poemId) => byId.get(poemId)).filter((poem) => poem !== undefined);
  const listedPoems = orderedPoems.filter((poem) => !poem.blankPage);

  return <main id="main-content" tabIndex={-1} className="page pt-16 pb-32">
    <div className="mb-16 flex max-w-[680px] items-center justify-between gap-6 text-xs text-neutral-500">
      <Link href={`/admin/books/${book.id}`}>← 책 수정으로</Link>
      <span>관리자 시집 미리보기</span>
    </div>
    <article className="max-w-[680px]">
      {book.cover && <Image src={book.cover} alt={`${plainRichText(book.title)} 표지`} width={640} height={960} className="mb-12 aspect-[2/3] w-full max-w-[320px] object-contain" />}
      <BookDescription title={book.title} body={book.description} />
    </article>
    {listedPoems.length ? <ol className="mt-20 max-w-[680px]">{listedPoems.map((poem, index) => <li key={poem.id}><Link href={`/admin/books/${book.id}/preview/${poem.id}`} className="grid grid-cols-[2rem_1fr] gap-4 py-5 no-underline hover:no-underline"><span className="text-xs text-neutral-400">{String(index + 1).padStart(2, "0")}</span><span className="book-type text-[18px]">{plainRichText(poem.title)}</span></Link></li>)}</ol> : <p className="mt-20 text-neutral-500">수록된 시가 아직 없습니다.</p>}
  </main>;
}
