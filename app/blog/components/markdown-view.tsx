"use client";

import React from "react";
import { Check, Copy, Info, AlertTriangle, Lightbulb } from "lucide-react";

interface MarkdownViewProps {
  content: string;
  className?: string;
}

/**
 * A robust, safe, dependency-free Markdown renderer tailored for Next.js App Router.
 * Styling comes from the shared content-page layer (app/site-pages.css) so articles
 * match the landing design language.
 */
export default function MarkdownView({ content, className = "" }: MarkdownViewProps) {
  const [copiedCodeIndex, setCopiedCodeIndex] = React.useState<number | null>(null);

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIndex(idx);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
  };

  // Helper to parse inline markdown (bold, italic, code, link)
  const renderInline = (text: string): React.ReactNode[] => {
    const nodes: React.ReactNode[] = [];
    let keyIdx = 0;

    // Pattern for inline code, links, images, bold, italic, strikethrough
    const inlineRegex =
      /(`[^`]+`)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(__([^_]+)__)|(_([^_]+)_)|(~~([^~]+)~~)|(\[([^\]]+)\]\(([^)]+)\))/g;

    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = inlineRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(text.substring(lastIndex, match.index));
      }

      const fullMatch = match[0];

      if (fullMatch.startsWith("`") && fullMatch.endsWith("`")) {
        // Inline code
        nodes.push(
          <code key={`code-${keyIdx++}`} className="md-inline">
            {fullMatch.slice(1, -1)}
          </code>
        );
      } else if (fullMatch.startsWith("**") || fullMatch.startsWith("__")) {
        // Bold
        nodes.push(
          <strong key={`b-${keyIdx++}`}>
            {fullMatch.slice(2, -2)}
          </strong>
        );
      } else if (fullMatch.startsWith("*") || fullMatch.startsWith("_")) {
        // Italic
        nodes.push(
          <em key={`i-${keyIdx++}`}>
            {fullMatch.slice(1, -1)}
          </em>
        );
      } else if (fullMatch.startsWith("~~")) {
        // Strikethrough
        nodes.push(
          <del key={`del-${keyIdx++}`}>
            {fullMatch.slice(2, -2)}
          </del>
        );
      } else if (fullMatch.startsWith("[")) {
        // Link [text](url)
        const linkText = match[12];
        const linkUrl = match[13];
        const isExternal = linkUrl.startsWith("http://") || linkUrl.startsWith("https://");
        nodes.push(
          <a
            key={`a-${keyIdx++}`}
            href={linkUrl}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
          >
            {linkText}
          </a>
        );
      }

      lastIndex = inlineRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      nodes.push(text.substring(lastIndex));
    }

    return nodes.length > 0 ? nodes : [text];
  };

  // Block parser
  const renderBlocks = () => {
    if (!content) return null;

    const lines = content.split("\n");
    const blocks: React.ReactNode[] = [];
    let i = 0;
    let blockKey = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Empty lines
      if (!line.trim()) {
        i++;
        continue;
      }

      // Fenced Code Block: ```lang ... ```
      if (line.trim().startsWith("```")) {
        const lang = line.trim().slice(3).trim() || "text";
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++; // skip closing ```
        const rawCode = codeLines.join("\n");
        const codeIdx = blockKey;

        blocks.push(
          <div key={`block-${blockKey++}`} className="md-code">
            <div className="md-code__bar">
              <span>{lang}</span>
              <button
                type="button"
                onClick={() => handleCopyCode(rawCode, codeIdx)}
                className="md-code__copy"
              >
                {copiedCodeIndex === codeIdx ? (
                  <>
                    <Check className="ico ico--sm" aria-hidden="true" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="ico ico--sm" aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
            <pre className="md-code__pre">
              <code>{rawCode}</code>
            </pre>
          </div>
        );
        continue;
      }

      // Headings
      if (line.startsWith("#")) {
        const match = line.match(/^(#{1,6})\s+(.*)$/);
        if (match) {
          const level = match[1].length;
          const text = match[2];
          const id = text
            .toLowerCase()
            .replace(/[^\w\s-]/g, "")
            .replace(/\s+/g, "-");

          if (level === 1) {
            blocks.push(
              <h1 id={id} key={`block-${blockKey++}`}>
                {renderInline(text)}
              </h1>
            );
          } else if (level === 2) {
            blocks.push(
              <h2 id={id} key={`block-${blockKey++}`}>
                {renderInline(text)}
              </h2>
            );
          } else if (level === 3) {
            blocks.push(
              <h3 id={id} key={`block-${blockKey++}`}>
                {renderInline(text)}
              </h3>
            );
          } else {
            blocks.push(
              <h4 id={id} key={`block-${blockKey++}`}>
                {renderInline(text)}
              </h4>
            );
          }
          i++;
          continue;
        }
      }

      // Blockquotes / Callout Box
      if (line.startsWith(">")) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].startsWith(">")) {
          quoteLines.push(lines[i].replace(/^>\s?/, ""));
          i++;
        }
        const fullQuote = quoteLines.join("\n").trim();

        // Check if callout like [!TIP], [!NOTE], [!WARNING]
        const isTip = fullQuote.startsWith("[!TIP]");
        const isWarning = fullQuote.startsWith("[!WARNING]") || fullQuote.startsWith("[!CAUTION]");
        const isNote = fullQuote.startsWith("[!NOTE]") || fullQuote.startsWith("[!IMPORTANT]");

        if (isTip || isWarning || isNote) {
          const cleanQuote = fullQuote.replace(/^\[!(TIP|WARNING|CAUTION|NOTE|IMPORTANT)\]\s*/i, "");
          const panelClass = isTip
            ? "panel panel--accent"
            : isWarning
            ? "panel panel--warn"
            : "panel";

          const Icon = isTip ? Lightbulb : isWarning ? AlertTriangle : Info;

          blocks.push(
            <div
              key={`block-${blockKey++}`}
              className={`md-callout ${panelClass}`}
            >
              <Icon className="ico ico--lg" aria-hidden="true" />
              <div>{renderInline(cleanQuote)}</div>
            </div>
          );
        } else {
          blocks.push(
            <blockquote key={`block-${blockKey++}`}>
              {renderInline(fullQuote)}
            </blockquote>
          );
        }
        continue;
      }

      // Unordered list: - or *
      if (/^\s*[-*+]\s+/.test(line)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          listItems.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
          i++;
        }
        blocks.push(
          <ul key={`block-${blockKey++}`}>
            {listItems.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list: 1. 2. 3.
      if (/^\s*\d+\.\s+/.test(line)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          listItems.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        blocks.push(
          <ol key={`block-${blockKey++}`}>
            {listItems.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ol>
        );
        continue;
      }

      // Image: ![alt](url)
      const imgMatch = line.match(/^!\[(.*?)\]\((.*?)\)$/);
      if (imgMatch) {
        const alt = imgMatch[1];
        const src = imgMatch[2];
        blocks.push(
          <figure key={`block-${blockKey++}`} className="md-figure">
            <div className="md-figure__frame">
              <img
                src={src}
                alt={alt || "Blog image"}
                loading="lazy"
              />
            </div>
            {alt && <figcaption className="md-figure__cap">{alt}</figcaption>}
          </figure>
        );
        i++;
        continue;
      }

      // Table: lines with pipes | col1 | col2 |
      if (line.includes("|") && lines[i + 1]?.includes("---")) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].includes("|")) {
          tableLines.push(lines[i]);
          i++;
        }

        if (tableLines.length >= 2) {
          const parseRow = (rowStr: string) =>
            rowStr
              .split("|")
              .map((c) => c.trim())
              .filter((c, idx, arr) => (idx === 0 && c === "" ? false : idx === arr.length - 1 && c === "" ? false : true));

          const headers = parseRow(tableLines[0]);
          const rows = tableLines.slice(2).map(parseRow);

          blocks.push(
            <div key={`block-${blockKey++}`} className="table-wrap">
              <table className="dtable">
                <thead>
                  <tr>
                    {headers.map((h, hIdx) => (
                      <th key={hIdx}>{renderInline(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, rIdx) => (
                    <tr key={rIdx}>
                      {r.map((cell, cIdx) => (
                        <td key={cIdx}>{renderInline(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
          continue;
        }
      }

      // Default: Paragraph
      const paragraphLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].startsWith("#") &&
        !lines[i].startsWith(">") &&
        !lines[i].trim().startsWith("```") &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !lines[i].match(/^!\[(.*?)\]\((.*?)\)$/)
      ) {
        paragraphLines.push(lines[i]);
        i++;
      }

      blocks.push(
        <p key={`block-${blockKey++}`}>
          {renderInline(paragraphLines.join(" "))}
        </p>
      );
    }

    return blocks;
  };

  return <div className={`md ${className}`.trim()}>{renderBlocks()}</div>;
}
