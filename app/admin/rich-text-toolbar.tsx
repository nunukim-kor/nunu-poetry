"use client";

import { type RefObject, useState } from "react";

type Props = { textareaRef: RefObject<HTMLTextAreaElement | null>; value: string; onChange: (value: string) => void; colorInputId: string; allowCenteredBox?: boolean };

export default function RichTextToolbar({ textareaRef, value, onChange, colorInputId, allowCenteredBox = false }: Props) {
  const [textColor, setTextColor] = useState("#8b2f2f");

  function update(next: string, start: number, end = start) {
    onChange(next);
    requestAnimationFrame(() => { textareaRef.current?.focus(); textareaRef.current?.setSelectionRange(start, end); });
  }
  function range() { return { start: textareaRef.current?.selectionStart ?? value.length, end: textareaRef.current?.selectionEnd ?? value.length }; }
  function insertLink() {
    const { start, end } = range();
    const label = value.slice(start, end) || window.prompt("링크에 표시할 문구를 입력하세요.", "링크 문구");
    if (!label) return;
    const href = window.prompt("연결할 주소를 입력하세요.", "https://");
    if (!href) return;
    const replacement = `[${label}](${href.trim()})`;
    update(value.slice(0, start) + replacement + value.slice(end), start + replacement.length);
  }
  function insertColor() {
    const { start, end } = range();
    const selected = value.slice(start, end) || "색상 글씨";
    const prefix = `[color=${textColor}]`;
    const replacement = `${prefix}${selected}[/color]`;
    update(value.slice(0, start) + replacement + value.slice(end), start + prefix.length, start + prefix.length + selected.length);
  }
  function insertFootnote() {
    const content = window.prompt("각주 내용을 입력하세요.");
    if (content === null) return;
    const used = Array.from(value.matchAll(/\[\^(\d+)\]/g), (match) => Number(match[1]));
    const number = Math.max(0, ...used) + 1;
    const { end } = range();
    const reference = `[^${number}]`;
    const withReference = value.slice(0, end) + reference + value.slice(end);
    const separator = withReference.trimEnd().length ? "\n\n" : "";
    update(`${withReference.trimEnd()}${separator}[^${number}]: ${content.trim() || "각주 내용"}`, end + reference.length);
  }
  function insertCenteredBox() {
    const { start, end } = range();
    const selected = value.slice(start, end) || window.prompt("페이지 가운데에 넣을 글을 입력하세요.");
    if (!selected) return;
    const content = selected.replace(/\r?\n/g, "[br]");
    const replacement = `[center]${content}[/center]`;
    update(value.slice(0, start) + replacement + value.slice(end), start + replacement.length);
  }

  return <>
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs" aria-label="본문 서식">
      <button type="button" onClick={insertLink} className="underline underline-offset-4">하이퍼링크</button>
      <span className="flex items-center gap-2"><label htmlFor={colorInputId}>글씨색</label><input id={colorInputId} type="color" value={textColor} onChange={(event) => setTextColor(event.target.value)} className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0" /><button type="button" onClick={insertColor} className="underline underline-offset-4">적용</button></span>
      <button type="button" onClick={insertFootnote} className="underline underline-offset-4">각주</button>
      {allowCenteredBox && <button type="button" onClick={insertCenteredBox} className="underline underline-offset-4">중앙 텍스트 상자</button>}
    </div>
    <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">글씨를 선택한 뒤 링크나 색상을 적용할 수 있습니다. 각주는 현재 커서 위치에 번호가 들어갑니다.{allowCenteredBox && " 중앙 텍스트 상자는 선택한 글을 별도 페이지의 정중앙에 배치합니다."}</p>
  </>;
}
