export type SafeInlineToken =
  | { type: "text"; value: string }
  | { type: "strong"; value: string }
  | { type: "code"; value: string };

export type SafeSummaryBlock =
  | { type: "paragraph"; tokens: SafeInlineToken[] }
  | { type: "ordered-list"; items: SafeInlineToken[][] }
  | { type: "unordered-list"; items: SafeInlineToken[][] };

const INLINE_PATTERN = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;

/**
 * Parses a single line into safe inline tokens (`text`, `strong`, `code`).
 * Raw HTML tags and Markdown links are intentionally left as literal text so
 * untrusted model output can never inject elements or executable URLs.
 */
export function parseSafeInlineMarkdown(line: string): SafeInlineToken[] {
  const tokens: SafeInlineToken[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(INLINE_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: "text", value: line.slice(lastIndex, start) });
    }

    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**") && raw.length > 4) {
      tokens.push({ type: "strong", value: raw.slice(2, -2) });
    } else if (raw.startsWith("`") && raw.endsWith("`") && raw.length > 2) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else {
      tokens.push({ type: "text", value: raw });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: "text", value: line.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Parses AI summary text into a minimal, strictly safe block AST
 * (paragraphs, ordered lists, unordered lists) suitable for DOM node creation
 * without `innerHTML`.
 */
export function parseSafeSummaryMarkdown(raw: string): SafeSummaryBlock[] {
  const normalized = raw.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];

  const blocks: SafeSummaryBlock[] = [];
  const lines = normalized.split("\n");

  let paragraphLines: string[] = [];
  let orderedItems: SafeInlineToken[][] = [];
  let unorderedItems: SafeInlineToken[][] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    blocks.push({
      type: "paragraph",
      tokens: parseSafeInlineMarkdown(paragraphLines.join(" ")),
    });
    paragraphLines = [];
  };

  const flushLists = () => {
    if (orderedItems.length > 0) {
      blocks.push({ type: "ordered-list", items: orderedItems });
      orderedItems = [];
    }
    if (unorderedItems.length > 0) {
      blocks.push({ type: "unordered-list", items: unorderedItems });
      unorderedItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushLists();
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (orderedMatch) {
      flushParagraph();
      if (unorderedItems.length > 0) flushLists();
      orderedItems.push(parseSafeInlineMarkdown(orderedMatch[1].trim()));
      continue;
    }

    const unorderedMatch = /^[-*•]\s+(.+)$/.exec(line);
    if (unorderedMatch) {
      flushParagraph();
      if (orderedItems.length > 0) flushLists();
      unorderedItems.push(parseSafeInlineMarkdown(unorderedMatch[1].trim()));
      continue;
    }

    flushLists();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushLists();
  return blocks;
}

/**
 * Renders parsed summary blocks using exclusively DOM node APIs
 * (`createElement` + `createTextNode`), guaranteeing zero HTML injection.
 */
export function renderSafeSummaryToFragment(
  raw: string,
  doc: Document = document
): DocumentFragment {
  const fragment = doc.createDocumentFragment();
  const blocks = parseSafeSummaryMarkdown(raw);

  const appendInline = (parent: HTMLElement, tokens: SafeInlineToken[]) => {
    for (const token of tokens) {
      if (token.type === "strong") {
        const strong = doc.createElement("strong");
        strong.className = "font-semibold text-foreground";
        strong.textContent = token.value;
        parent.append(strong);
      } else if (token.type === "code") {
        const code = doc.createElement("code");
        code.className =
          "rounded bg-muted/70 px-1 py-0.5 font-mono text-[0.85em]";
        code.textContent = token.value;
        parent.append(code);
      } else {
        parent.append(doc.createTextNode(token.value));
      }
    }
  };

  for (const block of blocks) {
    if (block.type === "paragraph") {
      const p = doc.createElement("p");
      p.className = "text-foreground/95 leading-relaxed";
      appendInline(p, block.tokens);
      fragment.append(p);
    } else {
      const list = doc.createElement(
        block.type === "ordered-list" ? "ol" : "ul"
      );
      list.className =
        block.type === "ordered-list"
          ? "list-decimal space-y-1.5 ps-5 text-foreground/95"
          : "list-disc space-y-1.5 ps-5 text-foreground/95";

      for (const itemTokens of block.items) {
        const li = doc.createElement("li");
        li.className = "leading-relaxed";
        appendInline(li, itemTokens);
        list.append(li);
      }
      fragment.append(list);
    }
  }

  return fragment;
}
