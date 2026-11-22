import { type PreparedRichText, RichTextInline } from "@/app/rich-text";

export default function PoemLines({ lines, prepared }: { lines: string[]; prepared: PreparedRichText }) {
  return <>{lines.map((line, index) => <span className="poem-line" key={index}>{line ? <RichTextInline text={line} prepared={prepared} scope="poem" /> : "\u00a0"}</span>)}</>;
}
