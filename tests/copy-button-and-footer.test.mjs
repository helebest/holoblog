import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const POST_PAGE_PATH = path.join(ROOT, "src/pages/posts/[...slug]/index.astro");
const ZH_CN_PATH = path.join(ROOT, "src/i18n/lang/zh-CN.ts");
const FOOTER_PATH = path.join(ROOT, "src/components/Footer.astro");

test("zh-CN footer copy uses 'All rights reserved' with middots and RSS link", () => {
  const zhCn = fs.readFileSync(ZH_CN_PATH, "utf8");
  const footer = fs.readFileSync(FOOTER_PATH, "utf8");

  assert.match(zhCn, /allRightsReserved:\s*"All rights reserved"/);
  assert.doesNotMatch(zhCn, /保留所有权利/);

  assert.match(
    footer,
    /<span>&#169;\s*\{currentYear\}\s*\{config\.site\.author\}<\/span>[\s\S]*?<span aria-hidden="true">·<\/span>[\s\S]*?<span>\{t\.footer\.allRightsReserved\}<\/span>[\s\S]*?<span aria-hidden="true">·<\/span>[\s\S]*?>\s*RSS\s*<\/a>/
  );
});

test("code-block copy button restores compact hover-reveal styling while keeping #23 a11y structure", () => {
  const source = fs.readFileSync(POST_PAGE_PATH, "utf8");

  const copyClassMatch = source.match(/copyButton\.className\s*=\s*`([^`]+)`/);
  assert.ok(
    copyClassMatch,
    "Expected template-literal copyButton.className in post page"
  );
  const classList = copyClassMatch[1];

  // Compact visual classes & desktop hover/focus reveal (mobile stays visible)
  for (const token of [
    "copy-code",
    "absolute",
    "end-2",
    "${topClass}",
    "z-1",
    "rounded-md",
    "border",
    "border-border",
    "bg-background/80",
    "px-2",
    "py-1",
    "text-xs",
    "leading-4",
    "text-muted-foreground",
    "backdrop-blur-sm",
    "transition-opacity",
    "hover:text-foreground",
    "focus-visible:opacity-100",
    "data-[copy-state]:opacity-100",
    "md:[@media(hover:hover)]:opacity-0",
    "md:[@media(hover:hover)]:group-hover:opacity-100",
    "md:[@media(hover:hover)]:group-focus-within:opacity-100",
  ]) {
    assert.ok(
      classList.includes(token),
      `Expected copyButton.className to include "${token}"`
    );
  }

  // Must not regress to the oversized #23 pill or hide unconditionally on non-hover viewports
  const tokens = classList.trim().split(/\s+/);
  for (const forbidden of [
    "min-h-11",
    "min-w-11",
    "px-3",
    "py-2",
    "font-medium",
    "text-foreground",
    "border-input-border",
    "opacity-0",
    "md:opacity-0",
  ]) {
    assert.equal(
      tokens.includes(forbidden),
      false,
      `copyButton.className must not include "${forbidden}"`
    );
  }

  // Kept #23 a11y/structure + restored --file-name-offset positioning
  assert.match(source, /copyButton\.type\s*=\s*"button"/);
  assert.match(
    source,
    /copyButton\.setAttribute\("aria-label",\s*copyButtonLabel\)/
  );
  assert.match(source, /id\s*=\s*"copy-status-announcer"/);
  assert.match(source, /setAttribute\("role",\s*"status"\)/);
  assert.match(source, /setAttribute\("aria-live",\s*"polite"\)/);
  assert.match(
    source,
    /wrapper\.className\s*=\s*"code-block-wrapper group relative"/
  );
  assert.match(source, /wrapper\.appendChild\(codeBlock\)/);
  assert.match(source, /wrapper\.appendChild\(copyButton\)/);
  assert.match(
    source,
    /wrapper\.style\.setProperty\("--file-name-offset",\s*fileNameOffset\)/
  );
  assert.match(
    source,
    /const topClass\s*=\s*hasFileNameOffset\s*\?\s*"top-\(--file-name-offset\)"\s*:\s*"top-2"/
  );
  assert.match(source, /copyButton\.textContent\s*=\s*"已复制"/);
  assert.match(source, /copyButton\.textContent\s*=\s*"复制失败"/);
});
