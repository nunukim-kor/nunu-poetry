"use client";

export default function TitleFootnoteButton({ title, body, onTitleChange, onBodyChange }: { title: string; body: string; onTitleChange: (value: string) => void; onBodyChange: (value: string) => void }) {
  function insertFootnote() {
    const content = window.prompt("제목 각주 내용을 입력하세요.");
    if (content === null) return;
    const used = Array.from(`${title}\n${body}`.matchAll(/\[\^(\d+)\]/g), (match) => Number(match[1]));
    const number = Math.max(0, ...used) + 1;
    const reference = `[^${number}]`;
    const separator = body.trimEnd().length ? "\n\n" : "";
    onTitleChange(`${title}${reference}`);
    onBodyChange(`${body.trimEnd()}${separator}[^${number}]: ${content.trim() || "각주 내용"}`);
  }

  return <button type="button" onClick={insertFootnote} className="mt-3 text-xs underline underline-offset-4">제목 각주</button>;
}
