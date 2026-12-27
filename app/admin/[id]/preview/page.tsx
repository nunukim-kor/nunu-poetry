import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PoemReader from "@/app/poem-reader";
import { adminPoem } from "@/lib/poems";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "nunupoetry - preview",
  robots: { index: false, follow: false },
};

export default async function AdminPoemPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const poem = await adminPoem((await params).id);
  if (!poem) notFound();

  return <main id="main-content" tabIndex={-1} className="page pt-16 pb-32">
    <div className="mb-10 flex max-w-[680px] items-center justify-between gap-6 text-xs text-neutral-500">
      <Link href={`/admin/${poem.id}`}>← 수정으로</Link>
      <span>관리자 미리보기</span>
    </div>
    <PoemReader title={poem.title} lines={poem.body} manualPageBreaks={poem.manualPageBreaks} continuous={poem.continuous} finalNavigation={<Link href={`/admin/${poem.id}`}>수정으로 돌아가기</Link>} />
  </main>;
}
