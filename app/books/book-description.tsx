"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { prepareRichText, RichTextFootnotes, RichTextInline } from "@/app/rich-text";

export default function BookDescription({ body }: { body: string }) {
  const prepared = useMemo(() => prepareRichText(body.split(/\n\s*\n/)), [body]);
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

  return <div className="mt-7 max-w-[560px] text-[15px] text-neutral-600">
    <div ref={contentRef} id="book-description" className={!expanded ? "book-description-collapsed" : undefined}>
      {prepared.content.map((paragraph, index) => <p className={index ? "mt-5 whitespace-pre-wrap" : "whitespace-pre-wrap"} key={index}><RichTextInline text={paragraph} prepared={prepared} scope="book-description" /></p>)}
      <RichTextFootnotes prepared={prepared} scope="book-description" className="mt-10" />
    </div>
    {canToggle && <button type="button" className="mt-4 text-xs text-neutral-500" aria-expanded={expanded} aria-controls="book-description" onClick={() => setExpanded((value) => !value)}>{expanded ? "접기" : "…더보기"}</button>}
  </div>;
}
