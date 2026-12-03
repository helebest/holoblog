const CAPTION_WRAPPER_PREFIX = /^（(?:注释)?大意：[ \t]*/;
const PROMPT_PREFIX = /^提示词：[ \t]*/;
const HTML_COMMENT_ONLY = /^(?:<!--[\s\S]*?-->\s*)+$/;

/**
 * Checks whether `text` is enclosed by a single matching pair of fullwidth
 * parentheses starting at index 0 and closing at the final character.
 */
const hasWrappingFullwidthParens = text => {
  if (!text.startsWith("（") || !text.endsWith("）")) return false;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "（") depth++;
    else if (text[i] === "）") depth--;
    if (depth === 0 && i < text.length - 1) return false;
    if (depth < 0) return false;
  }
  return depth === 0;
};

/**
 * Returns true when a fallback paragraph's complete text is wrapped in
 * `（大意：…）` or `（注释大意：…）` with matching outer fullwidth parentheses.
 */
export const isFallbackCaptionText = text => {
  const trimmed = text.trim();
  return (
    CAPTION_WRAPPER_PREFIX.test(trimmed) && hasWrappingFullwidthParens(trimmed)
  );
};

/**
 * Normalizes caption text: normalizes CRLF, trims at most one trailing
 * newline, and strips leading `（大意：` / `（注释大意：` (along with its
 * single wrapping trailing `）`) and an optional leading `提示词：` prefix.
 * Inner parentheses belonging to the sentence are preserved.
 */
export const stripCaptionLabels = raw => {
  let text = raw.replace(/\r\n/g, "\n").replace(/\n$/, "");

  if (CAPTION_WRAPPER_PREFIX.test(text)) {
    const hadWrappingClose = hasWrappingFullwidthParens(text);
    text = text.replace(CAPTION_WRAPPER_PREFIX, "");
    if (hadWrappingClose) {
      text = text.slice(0, -1);
    }
  }

  text = text.replace(PROMPT_PREFIX, "");
  return text;
};

const textOf = node => {
  if (node.type === "break") return "\n";
  if (typeof node.value === "string") return node.value;
  return (node.children ?? []).map(textOf).join("");
};

const isHtmlComment = node =>
  node.type === "html" && HTML_COMMENT_ONLY.test(node.value.trim());

const isCaptionFence = node =>
  node.type === "code" && (node.lang ?? "").trim().toLowerCase() === "caption";

const makePromptCaptionNode = text => ({
  type: "paragraph",
  data: {
    hName: "p",
    hProperties: { className: ["prompt-caption"] },
  },
  children: [{ type: "text", value: text }],
});

/**
 * Remark plugin that converts prompt/code translation captions into semantic
 * `<p class="prompt-caption">` nodes before `remark-rehype` and Shiki run,
 * preventing Shiki highlighting and the client-side copy-button wrapper from
 * treating translation blocks as code fences.
 *
 * Supports two forms:
 * 1. Preferred: a fenced code block with language `caption` (preserving
 *    internal line breaks).
 * 2. Fallback: a `（大意：…）` / `（注释大意：…）` paragraph immediately
 *    following a `code` node (ignoring intermediate HTML comment nodes such as
 *    `<!-- prettier-ignore -->`).
 */
export const remarkPromptCaption = () => tree => {
  const transform = node => {
    if (!Array.isArray(node.children)) return;

    let prevSignificant = null;

    node.children = node.children.map(child => {
      if (isCaptionFence(child)) {
        const caption = makePromptCaptionNode(
          stripCaptionLabels(child.value ?? "")
        );
        prevSignificant = caption;
        return caption;
      }

      if (
        child.type === "paragraph" &&
        prevSignificant?.type === "code" &&
        isFallbackCaptionText(textOf(child))
      ) {
        const caption = makePromptCaptionNode(
          stripCaptionLabels(textOf(child).trim())
        );
        prevSignificant = caption;
        return caption;
      }

      transform(child);
      if (!isHtmlComment(child)) {
        prevSignificant = child;
      }
      return child;
    });
  };

  transform(tree);
};
