import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const TYPOGRAPHY_CSS_PATH = path.resolve(
  import.meta.dirname,
  "../src/styles/typography.css"
);

test("article body copy (p, li) uses inter-ideograph justification with start-aligned last line", () => {
  const css = fs.readFileSync(TYPOGRAPHY_CSS_PATH, "utf8");

  const bodyCopyBlock = css.match(/p,\s*\n\s*li\s*\{([^}]*)\}/);
  assert.ok(bodyCopyBlock, "Expected `p, li { ... }` block in typography.css");

  const declarations = bodyCopyBlock[1];
  assert.match(declarations, /text-align:\s*justify;/);
  assert.match(declarations, /text-justify:\s*inter-ideograph;/);
  assert.match(declarations, /text-align-last:\s*start;/);
  assert.match(declarations, /text-wrap:\s*pretty;/);
  assert.doesNotMatch(css, /word-break:\s*break-all/);
});

test("justification is scoped to body p/li and not applied to headings or inline TOC", () => {
  const css = fs.readFileSync(TYPOGRAPHY_CSS_PATH, "utf8");

  const justifyMatches = css.match(/text-align:\s*justify;/g) ?? [];
  assert.equal(
    justifyMatches.length,
    1,
    "Only the `.app-prose` `p, li` rule should declare `text-align: justify`"
  );

  const headingsBlock = css.match(
    /h1,\s*\n\s*h2,\s*\n\s*h3,\s*\n\s*h4\s*\{([^}]*)\}/
  );
  assert.ok(headingsBlock, "Expected headings text-wrap block");
  assert.match(headingsBlock[1], /text-wrap:\s*balance;/);
  assert.doesNotMatch(headingsBlock[1], /text-align:\s*justify/);

  assert.match(
    css,
    /details\.toc-inline\s*\{[\s\S]*?li\s*\{\s*text-align:\s*start;\s*\}/
  );
});

test("blockquote paragraphs keep hard line breaks and are start-aligned, not justified", () => {
  const css = fs.readFileSync(TYPOGRAPHY_CSS_PATH, "utf8");

  const quoteP = css.match(/blockquote\s*\{[\s\S]*?\bp\s*\{([^}]*)\}/);
  assert.ok(
    quoteP,
    "Expected `blockquote { p { ... } }` rule in typography.css"
  );

  const declarations = quoteP[1];
  assert.match(declarations, /white-space:\s*pre-wrap;/);
  assert.match(declarations, /text-align:\s*start;/);
  assert.match(declarations, /text-align-last:\s*start;/);
  assert.match(declarations, /text-justify:\s*(?:auto|none|initial|unset);/);
  assert.doesNotMatch(declarations, /text-align:\s*justify/);
});
