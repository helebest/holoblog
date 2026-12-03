import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import {
  remarkPromptCaption,
  stripCaptionLabels,
} from "../src/utils/remarkPromptCaption.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const TYPOGRAPHY_CSS_PATH = path.join(ROOT, "src/styles/typography.css");
const BLOG_DIR = path.join(ROOT, "src/data/blog");

const runRemarkPlugin = tree => {
  remarkPromptCaption()(tree);
  return tree;
};

test("remarkPromptCaption converts a caption fence into a prompt-caption paragraph with preserved line breaks", () => {
  const tree = runRemarkPlugin({
    type: "root",
    children: [
      {
        type: "code",
        lang: "text",
        value: "These 4 files share a format.",
      },
      {
        type: "code",
        lang: "caption",
        value:
          "（大意：提示词：这 4 个文件共用一种格式。比较它们的十六进制 dump，找出：\n魔数、头结构、字段大小、字节序和记录布局。）\n",
      },
    ],
  });

  assert.equal(tree.children.length, 2);
  assert.equal(tree.children[0].type, "code");

  const caption = tree.children[1];
  assert.equal(caption.type, "paragraph");
  assert.equal(caption.data?.hName, "p");
  assert.deepEqual(caption.data?.hProperties?.className, ["prompt-caption"]);
  assert.equal(caption.children.length, 1);
  assert.equal(
    caption.children[0].value,
    "这 4 个文件共用一种格式。比较它们的十六进制 dump，找出：\n魔数、头结构、字段大小、字节序和记录布局。"
  );
  assert.doesNotMatch(caption.children[0].value, /（大意|（注释大意|提示词：/);
});

test("stripCaptionLabels trims at most one trailing newline and preserves inner parentheses", () => {
  assert.equal(stripCaptionLabels("第一行\n第二行\n"), "第一行\n第二行");
  assert.equal(stripCaptionLabels("第一行\n第二行\n\n"), "第一行\n第二行\n");
  assert.equal(
    stripCaptionLabels(
      "（注释大意：提示词：退出后为未登录状态（第一次尝试失败，已修复）。）"
    ),
    "退出后为未登录状态（第一次尝试失败，已修复）。"
  );
  assert.equal(
    stripCaptionLabels("提示词：只保留正文（括号内说明）"),
    "只保留正文（括号内说明）"
  );
});

test("remarkPromptCaption transforms fallback （大意：…） and （注释大意：…） paragraphs immediately following code blocks", () => {
  const tree = runRemarkPlugin({
    type: "root",
    children: [
      { type: "code", lang: "text", value: "example 1" },
      { type: "html", value: "<!-- prettier-ignore -->" },
      {
        type: "paragraph",
        children: [
          {
            type: "text",
            value:
              "（大意：退出登录后再打开，是未登录状态（第一次尝试失败，已修复）；证据为两张截图。）",
          },
        ],
      },
      { type: "code", lang: "bash", value: "example 2" },
      {
        type: "paragraph",
        children: [
          {
            type: "text",
            value: "（注释大意：提示词：以 high 力度审查 PR 1234。）",
          },
        ],
      },
    ],
  });

  const firstCaption = tree.children[2];
  assert.equal(firstCaption.type, "paragraph");
  assert.deepEqual(firstCaption.data?.hProperties?.className, [
    "prompt-caption",
  ]);
  assert.equal(
    firstCaption.children[0].value,
    "退出登录后再打开，是未登录状态（第一次尝试失败，已修复）；证据为两张截图。"
  );

  const secondCaption = tree.children[4];
  assert.equal(secondCaption.type, "paragraph");
  assert.deepEqual(secondCaption.data?.hProperties?.className, [
    "prompt-caption",
  ]);
  assert.equal(secondCaption.children[0].value, "以 high 力度审查 PR 1234。");
});

test("remarkPromptCaption leaves running prose and standalone paragraphs untouched", () => {
  const tree = runRemarkPlugin({
    type: "root",
    children: [
      {
        type: "paragraph",
        children: [
          { type: "text", value: "Grove 接着大意是说：「直接就这么做？」" },
        ],
      },
      {
        type: "paragraph",
        children: [
          {
            type: "text",
            value: "文中代码与配置示例保留原文，并在其后附中文大意。",
          },
        ],
      },
      {
        type: "paragraph",
        children: [
          { type: "text", value: "（大意：这段前面没有代码块，不应转换。）" },
        ],
      },
      { type: "code", lang: "text", value: "some code" },
      {
        type: "paragraph",
        children: [
          { type: "text", value: "这段正文紧跟代码块，但只是提到大意而已。" },
        ],
      },
    ],
  });

  for (const idx of [0, 1, 2, 4]) {
    assert.equal(tree.children[idx].type, "paragraph");
    assert.equal(tree.children[idx].data, undefined);
  }
});

test('Astro markdown pipeline renders caption fences as <p class="prompt-caption"> without Shiki <pre> or <em>', async () => {
  const processor = await createMarkdownProcessor({
    remarkPlugins: [remarkPromptCaption],
  });

  const md = [
    "```text",
    "These 4 files share a format.",
    "```",
    "",
    "```caption",
    "这 4 个文件共用一种格式。比较它们的十六进制 dump，找出：",
    "魔数、头结构、字段大小、字节序和记录布局。",
    "```",
  ].join("\n");

  const { code: html } = await processor.render(md);

  const preMatches = html.match(/<pre\b/g) ?? [];
  assert.equal(
    preMatches.length,
    1,
    "Only the source code fence should render as <pre>, never the caption fence"
  );
  assert.match(
    html,
    /<p class="prompt-caption">这 4 个文件共用一种格式。比较它们的十六进制 dump，找出：\n魔数、头结构、字段大小、字节序和记录布局。<\/p>/
  );
  assert.doesNotMatch(html, /<p class="prompt-caption">[\s\S]*<em>/);
});

test("typography.css styles p.prompt-caption as muted italic pre-wrap start-aligned caption without extra justify", () => {
  const css = fs.readFileSync(TYPOGRAPHY_CSS_PATH, "utf8");

  const captionRule = css.match(/p\.prompt-caption\s*\{([^}]*)\}/);
  assert.ok(
    captionRule,
    "Expected `p.prompt-caption { ... }` rule in typography.css"
  );

  const declarations = captionRule[1];
  assert.match(declarations, /font-style:\s*italic;/);
  assert.match(declarations, /white-space:\s*pre-wrap;/);
  assert.match(declarations, /text-align:\s*start;/);
  assert.match(declarations, /text-align-last:\s*start;/);
  assert.match(declarations, /text-justify:\s*(?:auto|none|initial|unset);/);
  assert.match(declarations, /text-muted-foreground/);
  assert.match(declarations, /text-sm/);
  assert.match(declarations, /leading-6/);
  assert.doesNotMatch(declarations, /text-align:\s*justify/);

  // Tight spacing works both before and after client-side .code-block-wrapper wrapping
  assert.match(
    css,
    /:is\(pre,\s*\.code-block-wrapper\):has\(\+\s*p\.prompt-caption\)/
  );
  assert.match(
    css,
    /\.code-block-wrapper:has\(\+\s*p\.prompt-caption\)\s*>\s*pre/
  );
});

test("blog posts contain no legacy （大意：/（注释大意： wrappers while preserving running prose and approved excerpt", () => {
  const files = fs
    .readdirSync(BLOG_DIR, { recursive: true })
    .filter(f => /\.mdx?$/.test(String(f)));

  let captionFenceCount = 0;

  for (const rel of files) {
    const content = fs.readFileSync(path.join(BLOG_DIR, String(rel)), "utf8");
    assert.doesNotMatch(
      content,
      /（(?:注释)?大意：/,
      `Legacy （大意：/（注释大意： wrapper still present in ${rel}`
    );
    captionFenceCount += (content.match(/^```caption$/gm) ?? []).length;
  }

  assert.ok(
    captionFenceCount >= 45,
    `Expected at least 45 caption fences across blog posts, found ${captionFenceCount}`
  );

  const ambition = fs.readFileSync(
    path.join(BLOG_DIR, "ambition-is-your-agents-bottleneck.md"),
    "utf8"
  );
  assert.match(ambition, /Grove 接着大意是说：/);

  const shipping = fs.readFileSync(
    path.join(BLOG_DIR, "claude-code-shipping-guide.md"),
    "utf8"
  );
  assert.match(shipping, /并在其后附中文大意。/);

  const opus = fs.readFileSync(
    path.join(BLOG_DIR, "opus-55-reverse-engineer-setup.md"),
    "utf8"
  );
  assert.ok(
    opus.includes(
      [
        "```caption",
        "这 4 个文件共用一种格式。比较它们的十六进制 dump，找出：",
        "魔数、头结构、字段大小、字节序和记录布局。",
        "把一份 Kaitai Struct 规格写到 notes/format.ksy，再写一个",
        "Python 解析器到 notes/parse.py。",
        "```",
      ].join("\n")
    ),
    "Expected approved Step 6 caption excerpt verbatim in opus-55-reverse-engineer-setup.md"
  );
});
