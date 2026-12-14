"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { prepareRichText, referencedFootnotes, RichTextFootnotes, RichTextInline } from "@/app/rich-text";

export default function BookDescription({ title, body = "" }: { title: string; body?: string }) {
  const parts = useMemo(() => body.split(/\n\s*\n/).filter((part) => part.length > 0), [body]);
  const prepared = useMemo(() => prepareRichText(parts, [title]), [parts, title]);
  const titleFootnotes = referencedFootnotes([title], prepared);
  const bodyFootnotes = referencedFootnotes(prepared.content, prepared).filter((label) => !titleFootnotes.includes(label));
  const contentRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [canToggle, setCanToggle] = useState(false);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const measure = () => {
      const lineHeight = Number.parseFloat(getComputedStyle(content).lineHeight);
      setCanToggle(content.scrollHeight > lineHeight * 4 + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [body]);

  return <>
    <h1 className="book-type text-[25px] font-normal"><RichTextInline text={title} prepared={prepared} scope="book-title" /></h1>
    <RichTextFootnotes prepared={prepared} scope="book-title" labels={titleFootnotes} className="mt-5 max-w-[560px] text-neutral-600" />
    {body && <div className="mt-7 max-w-[560px] text-[15px] text-neutral-600">
      <div ref={contentRef} id="book-description" className={!expanded ? "book-description-collapsed" : undefined}>
      {prepared.content.map((paragraph, index) => <p className={index ? "mt-5 whitespace-pre-wrap" : "whitespace-pre-wrap"} key={index}><RichTextInline text={paragraph} prepared={prepared} scope="book-description" /></p>)}
        <RichTextFootnotes prepared={prepared} scope="book-description" labels={bodyFootnotes} className="mt-10" />
      </div>
      {canToggle && <button type="button" className="mt-4 text-xs text-neutral-500" aria-expanded={expanded} aria-controls="book-description" onClick={() => setExpanded((value) => !value)}>{expanded ? "접기" : "…더보기"}</button>}
    </div>}
  </>;
}
