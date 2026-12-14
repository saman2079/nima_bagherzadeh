import type { ReactNode } from "react";
import { safeUrl, type RichDoc, type RichMark, type RichNode } from "@/lib/richtext";

// Server-side renderer for the Tiptap JSON document. No dangerouslySetInnerHTML:
// unknown nodes are skipped, URLs go through an allowlist.

function applyMarks(text: string, marks: RichMark[] | undefined): ReactNode {
  let out: ReactNode = text;
  for (const m of marks ?? []) {
    switch (m.type) {
      case "bold": out = <strong>{out}</strong>; break;
      case "italic": out = <em>{out}</em>; break;
      case "strike": out = <s>{out}</s>; break;
      case "underline": out = <u>{out}</u>; break;
      case "code": out = <code>{out}</code>; break;
      case "link": {
        const href = safeUrl(m.attrs?.href);
        if (href) out = <a href={href} rel="noopener noreferrer" target={href.startsWith("/") ? undefined : "_blank"}>{out}</a>;
        break;
      }
    }
  }
  return out;
}

function renderChildren(nodes: RichNode[] | undefined): ReactNode {
  return (nodes ?? []).map((n, i) => <Node key={i} node={n} />);
}

function Node({ node }: { node: RichNode }): ReactNode {
  switch (node.type) {
    case "text": return applyMarks(node.text ?? "", node.marks);
    case "paragraph": return <p>{renderChildren(node.content)}</p>;
    case "heading": {
      const level = Number(node.attrs?.level);
      const kids = renderChildren(node.content);
      return level <= 2 ? <h2>{kids}</h2> : level === 3 ? <h3>{kids}</h3> : <h4>{kids}</h4>;
    }
    case "bulletList": return <ul>{renderChildren(node.content)}</ul>;
    case "orderedList": return <ol>{renderChildren(node.content)}</ol>;
    case "listItem": return <li>{renderChildren(node.content)}</li>;
    case "blockquote": return <blockquote>{renderChildren(node.content)}</blockquote>;
    case "codeBlock": return <pre dir="ltr"><code>{renderChildren(node.content)}</code></pre>;
    case "horizontalRule": return <hr />;
    case "hardBreak": return <br />;
    case "image": {
      const src = safeUrl(node.attrs?.src);
      if (!src) return null;
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={src} alt={typeof node.attrs?.alt === "string" ? node.attrs.alt : ""} loading="lazy" />;
    }
    default: return null;
  }
}

export function RichText({ doc }: { doc: RichDoc }) {
  return <div className="rich">{renderChildren(doc.content)}</div>;
}
