import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BookVisitTracker } from "@/app/analytics-tracker";
import BookDescription from "@/app/books/book-description";
import { publishedBook } from "@/lib/books";
import { plainRichText } from "@/app/rich-text";

export const dynamic = "force-dynamic";

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const book = await publishedBook((await params).slug);
  if (!book) notFound();
  const listedPoems = book.poems.filter((poem) => !poem.blankPage);
  return <main id="main-content" tabIndex={-1} className="page pt-28 pb-32">
    <BookVisitTracker bookSlug={book.slug} />
    <article className="max-w-[680px]">
      {book.cover && <Image src={book.cover} alt={`${plainRichText(book.title)} 표지`} width={640} height={960} className="mb-12 aspect-[2/3] w-full max-w-[320px] object-contain" />}
      <BookDescription title={book.title} body={book.description} />
    </article>
    {listedPoems.length ? <ol className="mt-20 max-w-[680px]">{listedPoems.map((poem, index) => <li key={poem.id}><Link href={`/books/${book.slug}/${poem.id}`} className="grid grid-cols-[2rem_1fr] gap-4 py-5 no-underline hover:no-underline"><span className="text-xs text-neutral-400">{String(index + 1).padStart(2, "0")}</span><span className="book-type text-[18px]">{plainRichText(poem.title)}</span></Link></li>)}</ol> : <p className="mt-20 text-neutral-500">공개된 시가 아직 없습니다.</p>}
  </main>;
}
