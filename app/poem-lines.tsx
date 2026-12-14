import { type PreparedRichText, RichTextInline } from "@/app/rich-text";

export default function PoemLines({ lines, prepared }: { lines: string[]; prepared: PreparedRichText }) {
  return <>{lines.map((line, index) => {
    const centered = line.match(/^\[center\]([\s\S]*)\[\/center\]$/);
    if (!centered) return <span className="poem-line" key={index}>{line ? <RichTextInline text={line} prepared={prepared} scope="poem" /> : "\u00a0"}</span>;
    const parts = centered[1].split("[br]");
    return <span className="poem-line poem-centered-box" key={index}><span>{parts.map((part, partIndex) => <span key={partIndex}>{partIndex > 0 && <br />}<RichTextInline text={part} prepared={prepared} scope="poem" /></span>)}</span></span>;
  })}</>;
}
