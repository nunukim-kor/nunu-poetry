"use client";

import { Fragment, type ReactNode, type TouchEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import PoemLines from "@/app/poem-lines";
import { clearPoemBookmark, readPoemBookmark, savePoemBookmark, type PoemBookmark } from "@/app/poem-bookmark";
import { plainRichText, prepareRichText, referencedFootnotes, RichTextFootnotes, RichTextInline } from "@/app/rich-text";

type PageRange = { start: number; end: number };

function splitManualPages(lines: string[], breaks: number[]) {
  const text = lines.join("\n");
  const offsets = [...new Set(breaks)].filter((offset) => offset > 0 && offset < text.length).sort((a, b) => a - b);
  const boundaries = [0, ...offsets, text.length];
  return boundaries.slice(0, -1).map((start, index) => text.slice(start, boundaries[index + 1]).split("\n"));
}

function calculatePages(lines: string[], heights: number[], capacity: number): PageRange[] {
  if (!lines.length || !heights.length || capacity <= 0) return [{ start: 0, end: lines.length }];

  const pages: PageRange[] = [];
  let pageStart = 0;
  let used = 0;
  let index = 0;

  while (index < lines.length) {
    let groupEnd = index + 1;
    while (groupEnd < lines.length && lines[groupEnd - 1].trim() !== "") groupEnd += 1;
    while (groupEnd < lines.length && lines[groupEnd].trim() === "") groupEnd += 1;
    const groupHeight = heights.slice(index, groupEnd).reduce((sum, height) => sum + height, 0);

    if (used > 0 && used + groupHeight > capacity) {
      pages.push({ start: pageStart, end: index });
      pageStart = index;
      used = 0;
    }

    if (groupHeight <= capacity) {
      used += groupHeight;
      index = groupEnd;
      continue;
    }

    while (index < groupEnd) {
      const lineHeight = heights[index] || 1;
      if (used > 0 && used + lineHeight > capacity) {
        pages.push({ start: pageStart, end: index });
        pageStart = index;
        used = 0;
      }
      used += lineHeight;
      index += 1;
    }
  }

  if (pageStart < lines.length || pages.length === 0) pages.push({ start: pageStart, end: lines.length });
  return pages.filter((page) => page.end > page.start);
}

export default function PoemReader({ title, lines, previousNavigation, finalNavigation, blank = false, hideTitle = false, manualPageBreaks, continuous = false }: { title: string; lines: string[]; previousNavigation?: ReactNode; finalNavigation: ReactNode; blank?: boolean; hideTitle?: boolean; manualPageBreaks?: number[]; continuous?: boolean }) {
  const prepared = useMemo(() => prepareRichText(lines, [title]), [lines, title]);
  const plainTitle = plainRichText(title);
  const contentLines = prepared.content;
  const manualPages = useMemo(() => manualPageBreaks?.length ? splitManualPages(contentLines, manualPageBreaks) : null, [contentLines, manualPageBreaks]);
  const pathname = usePathname();
  const router = useRouter();
  const sheetRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const navigationRef = useRef<HTMLElement>(null);
  const touchStart = useRef<number | null>(null);
  const restoredPath = useRef<string | null>(null);
  const [measuredPages, setPages] = useState<PageRange[]>([{ start: 0, end: contentLines.length }]);
  const [storedPageIndex, setPageIndex] = useState(0);
  const pages = continuous ? [{ start: 0, end: contentLines.length }] : measuredPages;
  const pageIndex = continuous ? 0 : storedPageIndex;
  const [bookmark, setBookmark] = useState<PoemBookmark | null>(null);
  const [hasMeasured, setHasMeasured] = useState(false);
  const [oversizedLineIndexes, setOversizedLineIndexes] = useState<number[]>([]);

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const measure = measureRef.current;
    if (!sheet || !measure) return;

    const repaginate = () => {
      const lineElements = Array.from(measure.querySelectorAll<HTMLElement>(".poem-line"));
      const heights = lineElements.map((element) => element.getBoundingClientRect().height);
      const nextPages = manualPages
        ? manualPages.map((_, index) => ({ start: index, end: index + 1 }))
        : calculatePages(contentLines, heights, sheet.clientHeight);
      setOversizedLineIndexes(heights.flatMap((height, index) => height > sheet.clientHeight ? [index] : []));
      setPages(nextPages);
      setPageIndex((current) => Math.min(current, Math.max(nextPages.length - 1, 0)));
      setHasMeasured(true);
    };

    repaginate();
    const observer = new ResizeObserver(repaginate);
    observer.observe(sheet);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [contentLines, manualPages, continuous]);

  useEffect(() => {
    setPageIndex(0);
    setBookmark(readPoemBookmark());
    restoredPath.current = null;
  }, [pathname, title]);

  useEffect(() => {
    if (!hasMeasured || !bookmark || bookmark.path !== pathname || restoredPath.current === pathname) return;
    restoredPath.current = pathname;
    setPageIndex(Math.min(bookmark.pageIndex, Math.max(pages.length - 1, 0)));
  }, [bookmark, hasMeasured, pages.length, pathname]);

  const currentPage = pages[pageIndex] ?? pages[0];
  const currentLines = continuous ? contentLines : manualPages?.[pageIndex] ?? contentLines.slice(currentPage.start, currentPage.end);
  const isScrollablePage = !continuous && !manualPages && oversizedLineIndexes.some((index) => index >= currentPage.start && index < currentPage.end);
  const currentFootnotes = referencedFootnotes(pageIndex === 0 ? [title, ...currentLines] : currentLines, prepared);
  const isLastPage = pageIndex === pages.length - 1;
  const goPrevious = () => setPageIndex((current) => Math.max(0, current - 1));
  const goNext = () => setPageIndex((current) => Math.min(pages.length - 1, current + 1));

  useEffect(() => {
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
  }, [pageIndex, pathname]);

  useEffect(() => {
    const turnPage = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"))) return;
      if (event.key === "ArrowLeft" && pageIndex > 0) {
        event.preventDefault();
        setPageIndex((current) => Math.max(0, current - 1));
      }
      if (event.key === "ArrowLeft" && pageIndex === 0) {
        const previousPoem = navigationRef.current?.querySelector<HTMLElement>("[data-poem-previous]");
        if (previousPoem) {
          event.preventDefault();
          previousPoem.click();
        }
      }
      if (event.key === "ArrowRight") {
        if (pageIndex < pages.length - 1) {
          event.preventDefault();
          setPageIndex((current) => Math.min(pages.length - 1, current + 1));
          return;
        }
        const nextPoem = navigationRef.current?.querySelector<HTMLElement>("[data-poem-next]");
        if (nextPoem) {
          event.preventDefault();
          nextPoem.click();
        }
      }
    };
    window.addEventListener("keydown", turnPage);
    return () => window.removeEventListener("keydown", turnPage);
  }, [pageIndex, pages.length]);

  const isCurrentBookmark = bookmark?.path === pathname && bookmark.pageIndex === pageIndex;

  function toggleBookmark() {
    if (isCurrentBookmark) {
      clearPoemBookmark();
      setBookmark(null);
      return;
    }
    const next = { path: pathname, title: plainTitle, pageIndex };
    savePoemBookmark(next);
    setBookmark(next);
  }

  function goToBookmark() {
    if (!bookmark) return;
    if (bookmark.path === pathname) setPageIndex(Math.min(bookmark.pageIndex, Math.max(pages.length - 1, 0)));
    else router.push(bookmark.path);
  }

  function finishSwipe(event: TouchEvent<HTMLElement>) {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (distance > 55 && pageIndex > 0) goPrevious();
    if (distance < -55 && !isLastPage) goNext();
  }

  return <article className="poem-reader max-w-[680px]" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={finishSwipe}>
    {!blank && !hideTitle && <h1 key={pathname} className="poem-title poem-reader-page book-type mb-10 text-[22px] font-normal leading-relaxed"><RichTextInline text={title} prepared={prepared} scope="poem" /></h1>}
    <div ref={sheetRef} className={continuous ? "break-words" : `poem-reader-sheet${manualPages ? " poem-reader-sheet-natural" : ""}${isScrollablePage ? " poem-reader-sheet-scrollable" : ""}`} tabIndex={continuous ? undefined : 0} aria-label={continuous ? undefined : blank ? "빈 페이지" : `${plainTitle}, ${pageIndex + 1}페이지`}>
      <div key={`${pathname}-${pageIndex}`} className="poem-reader-page poem-body">
        <PoemLines lines={currentLines} prepared={prepared} continuous={continuous} />
      </div>
    </div>
    {!continuous && <div ref={measureRef} className="poem-reader-measure poem-body" aria-hidden="true"><PoemLines lines={contentLines} prepared={prepared} /></div>}
    {!blank && <RichTextFootnotes prepared={prepared} scope="poem" labels={currentFootnotes} className={continuous ? "poem-page-footnotes break-words" : "poem-page-footnotes"} />}
    {!blank && !continuous && <p className="mt-3 text-center text-[11px] text-neutral-400" aria-live="polite">{pageIndex + 1} / {pages.length}</p>}
    <nav ref={navigationRef} className="mt-3 flex min-h-8 items-center justify-center gap-9 text-[14px]" aria-label="시 페이지 및 작품 이동">
      <Fragment key="previous">
        {pageIndex > 0 ? <button type="button" onClick={goPrevious} aria-label="이전 페이지" className="text-[18px] leading-none text-black">◀</button> : previousNavigation}
      </Fragment>
      <Fragment key="next">
        {isLastPage ? finalNavigation : <button type="button" onClick={goNext} aria-label="다음 페이지" className="text-[18px] leading-none text-black">▶</button>}
      </Fragment>
    </nav>
    {!blank && <div className="mt-5 flex min-h-5 items-center justify-center gap-7 text-[11px] text-neutral-500" aria-label="책갈피">
      <button type="button" onClick={toggleBookmark}>{isCurrentBookmark ? "책갈피 해제" : continuous ? "이 글 책갈피" : "현재 페이지 책갈피"}</button>
      {bookmark && !isCurrentBookmark && <button type="button" onClick={goToBookmark}>책갈피로 이동</button>}
    </div>}
  </article>;
}
