import type { ReactNode } from "react";

export type PreparedRichText = {
  content: string[];
  definitions: Map<string, string>;
  numbers: Map<string, number>;
  order: string[];
};

const inlinePattern = /(\[\[color=(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/color\]\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\[color=(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/color\]|\[\^([A-Za-z0-9_-]+)\]|\[fall\]([\s\S]*?)\[\/fall\])/g;
const footnoteDefinitionPattern = /^\[\^([A-Za-z0-9_-]+)\]:\s*([\s\S]*)$/;
const footnoteReferencePattern = /\[\^([A-Za-z0-9_-]+)\]/g;

function safeHref(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^https?:\/\/\S+$/i.test(value) || /^mailto:[^\s@]+@[^\s@]+$/i.test(value)) return value;
  return null;
}

export function prepareRichText(parts: string[], leadingReferences: string[] = []): PreparedRichText {
  const definitions = new Map<string, string>();
  const content: string[] = [];
  for (const part of parts) {
    const definition = part.match(footnoteDefinitionPattern);
    if (definition) definitions.set(definition[1], definition[2]);
    else content.push(part);
  }
  while (content.at(-1)?.trim() === "") content.pop();

  const order: string[] = [];
  for (const part of [...leadingReferences, ...content]) {
    for (const match of part.matchAll(footnoteReferencePattern)) {
      const label = match[1];
      if (definitions.has(label) && !order.includes(label)) order.push(label);
    }
  }
  return { content, definitions, order, numbers: new Map(order.map((label, index) => [label, index + 1])) };
}

export function plainRichText(text: string) {
  return text
    .replace(footnoteReferencePattern, "")
    .replace(/^\[center\]([\s\S]*)\[\/center\]$/, "$1")
    .replace(/\[br\]/g, " ")
    .replace(/\[fall\]([\s\S]*?)\[\/fall\]/g, "$1")
    .replace(/\[color=#[0-9a-fA-F]{6}\]([\s\S]*?)\[\/color\]/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1");
}

export function referencedFootnotes(parts: string[], prepared: PreparedRichText) {
  const labels: string[] = [];
  for (const part of parts) {
    for (const match of part.matchAll(footnoteReferencePattern)) {
      if (prepared.numbers.has(match[1]) && !labels.includes(match[1])) labels.push(match[1]);
    }
  }
  return labels;
}

export function RichTextInline({ text, prepared, scope = "content", allowFootnotes = true }: { text: string; prepared: PreparedRichText; scope?: string; allowFootnotes?: boolean }) {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(inlinePattern)) {
    const index = match.index ?? 0;
    if (index > cursor) nodes.push(text.slice(cursor, index));
    if (match[2] && match[3] !== undefined && match[4]) {
      const href = safeHref(match[4]);
      if (!href) nodes.push(match[0]);
      else {
        const external = /^https?:\/\//i.test(href);
        nodes.push(<a className="rich-text-link" href={href} key={`colored-link-${index}`} style={{ color: match[2] }} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{match[3]}</a>);
      }
    } else if (match[5] && match[6]) {
      const href = safeHref(match[6]);
      if (!href) nodes.push(match[0]);
      else {
        const external = /^https?:\/\//i.test(href);
        nodes.push(<a className="rich-text-link" href={href} key={`link-${index}`} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{match[5]}</a>);
      }
    } else if (match[7] && match[8] !== undefined) {
      nodes.push(<span key={`color-${index}`} style={{ color: match[7] }}>{match[8]}</span>);
    } else if (allowFootnotes && match[9] && prepared.numbers.has(match[9])) {
      const label = match[9];
      nodes.push(<sup className="rich-footnote-ref" key={`footnote-${index}`}><a href={`#fn-${scope}-${label}`} aria-label={`각주 ${prepared.numbers.get(label)}`}>{prepared.numbers.get(label)}</a></sup>);
    } else if (match[10]) {
      nodes.push(<span className="rich-falling-text" aria-label={match[10]} key={`fall-${index}`}>{Array.from(match[10]).map((character, characterIndex) => <span aria-hidden="true" key={characterIndex}>{character}</span>)}</span>);
    } else nodes.push(match[0]);
    cursor = index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return <>{nodes}</>;
}

export function RichTextFootnotes({ prepared, scope = "content", labels = prepared.order, className = "" }: { prepared: PreparedRichText; scope?: string; labels?: string[]; className?: string }) {
  if (!labels.length) return null;
  return <section className={`rich-footnotes ${className}`.trim()} aria-label="각주"><ol>
    {labels.map((label) => <li id={`fn-${scope}-${label}`} value={prepared.numbers.get(label)} key={label}><RichTextInline text={prepared.definitions.get(label) ?? ""} prepared={prepared} scope={scope} allowFootnotes={false} /></li>)}
  </ol></section>;
}
