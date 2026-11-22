import { prepareRichText, RichTextFootnotes, RichTextInline } from "@/app/rich-text";

export function SanmoonBody({ paragraphs }: { paragraphs: string[] }) {
  const prepared = prepareRichText(paragraphs);
  return <div className="sanmoon-body mt-16">
    {prepared.content.map((paragraph, index) => <p className="sanmoon-paragraph" key={index}><RichTextInline text={paragraph} prepared={prepared} scope="sanmoon" /></p>)}
    <RichTextFootnotes prepared={prepared} scope="sanmoon" className="mt-16" />
  </div>;
}
