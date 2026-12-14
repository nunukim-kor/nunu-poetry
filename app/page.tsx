import Image from "next/image";
import Link from "next/link";
import HomeScrollReset from "@/app/home-scroll-reset";
import { latestPublishedBook } from "@/lib/books";
import { latestPoem } from "@/lib/poems";
import { plainRichText } from "@/app/rich-text";
export const dynamic = "force-dynamic";
const videoReplacesPoemsThrough = "2026-11-08";

export default async function Home() {
  const [poem, book] = await Promise.all([latestPoem(), latestPublishedBook()]);
  const showBook = Boolean(book?.date && (!poem || book.date >= poem.date));
  const latestPublishedDate = showBook ? book?.date : poem?.date;
  const showTemporaryVideo = !latestPublishedDate || latestPublishedDate <= videoReplacesPoemsThrough;
  const item = !showTemporaryVideo && showBook && book
    ? { type: "시집", title: book.title, date: book.date ?? "", cover: book.cover, href: `/books/${book.slug}`, book: true }
    : !showTemporaryVideo && poem
      ? { type: "시", title: poem.title, date: poem.date, cover: poem.coverImage, href: `/poems/${poem.id}`, book: false }
      : undefined;
  const itemTitle = item ? plainRichText(item.title) : "";

  return <main id="main-content" tabIndex={-1} className="page pb-32 pt-20">
    <HomeScrollReset />
    {showTemporaryVideo ? <section className="mx-auto w-full max-w-[820px]" aria-label="영상">
      <iframe
        className="aspect-video w-full border-0"
        src="https://www.youtube-nocookie.com/embed/cBNZt4t2r6I"
        title="김누누 영상"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </section> : item ? <article className="home-cover-feature">
      <Link href={item.href} className="block w-fit no-underline hover:no-underline" aria-label={`${item.type} ${itemTitle} 읽기`}>
        <div className={item.book ? "home-cover home-book-cover" : "home-cover home-poem-cover"}>
          {item.cover
            ? <Image src={item.cover} alt={`${itemTitle} 표지`} fill priority sizes={item.book ? "320px" : "300px"} className="object-contain" />
            : <span className="home-cover-title book-type">{itemTitle}</span>}
        </div>
        <p className="mt-6 text-xs text-neutral-500">{item.type} · {item.date}</p>
        <h1 className="book-type mt-2 text-[21px] font-normal leading-relaxed">{itemTitle}</h1>
      </Link>
    </article> : <p className="book-type text-lg">아직 공개된 작품이 없습니다.</p>}
  </main>;
}
