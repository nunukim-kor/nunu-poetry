import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SanmoonViewTracker } from "@/app/analytics-tracker";
import { SanmoonBody } from "@/app/sanmoon/sanmoon-body";
import { plainRichText, prepareRichText, RichTextInline } from "@/app/rich-text";
import { publishedSanmoonEntry } from "@/lib/sanmoon";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const essay = await publishedSanmoonEntry((await params).slug);
  if (!essay) return {};
  const title = plainRichText(essay.title);
  const description = essay.description || `김누누의 산문 「${title}」`;
  return {
    description,
    alternates: { canonical: `/sanmoon/${essay.slug}` },
    openGraph: { type: "article", title: `${title} — 김누누`, description, url: `/sanmoon/${essay.slug}` },
  };
}

export default async function SanmoonDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const essay = await publishedSanmoonEntry((await params).slug);
  if (!essay) notFound();
  const prepared = prepareRichText(essay.body, [essay.title]);
  return <main id="main-content" tabIndex={-1} className="page pt-28 pb-32">
    <SanmoonViewTracker sanmoonId={essay.id} />
    <article className="max-w-[680px]">
      <h1 className="book-type text-[23px] font-normal leading-relaxed"><RichTextInline text={essay.title} prepared={prepared} scope="sanmoon" /></h1>
      {essay.description && <p className="mt-5 text-sm leading-relaxed text-neutral-500">{essay.description}</p>}
      <SanmoonBody title={essay.title} paragraphs={essay.body} />
    </article>
  </main>;
}
