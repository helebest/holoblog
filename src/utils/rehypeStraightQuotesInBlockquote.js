/**
 * Astro's default smartypants turns ASCII ' and " into typographic quotes.
 * Prompt blockquotes should keep the original straight punctuation so Latin
 * metrics stay tight (Noto Sans SC gives typographic quotes CJK sidebearings).
 * Leaves Chinese 「」 (and body copy outside blockquotes) alone.
 */
const STRAIGHTEN = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201A": "'",
  "\u201B": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u201E": '"',
  "\u201F": '"',
};

const STRAIGHTEN_RE = /[\u2018\u2019\u201A\u201B\u201C\u201D\u201E\u201F]/g;

const straighten = value =>
  value.replace(STRAIGHTEN_RE, ch => STRAIGHTEN[ch] ?? ch);

const walk = (node, inQuote) => {
  if (node.type === "text" && inQuote && typeof node.value === "string") {
    node.value = straighten(node.value);
    return;
  }
  const next =
    inQuote || (node.type === "element" && node.tagName === "blockquote");
  if (node.children) {
    for (const child of node.children) walk(child, next);
  }
};

export const rehypeStraightQuotesInBlockquote = () => tree => {
  walk(tree, false);
};
