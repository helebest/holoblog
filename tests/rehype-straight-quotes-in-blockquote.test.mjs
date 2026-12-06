import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { rehypeStraightQuotesInBlockquote } from "../src/utils/rehypeStraightQuotesInBlockquote.js";

const typographic = "I’d say “Friday’s update”.";
const straight = `I'd say "Friday's update".`;

test("straightens typographic quotes inside blockquotes only", () => {
  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "blockquote",
        properties: {},
        children: [
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [{ type: "text", value: typographic }],
          },
        ],
      },
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [{ type: "text", value: typographic }],
      },
    ],
  };

  rehypeStraightQuotesInBlockquote()(tree);

  assert.equal(tree.children[0].children[0].children[0].value, straight);
  assert.equal(tree.children[1].children[0].value, typographic);
});

test("leaves Chinese corner quotes alone in blockquotes", () => {
  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "blockquote",
        properties: {},
        children: [
          {
            type: "element",
            tagName: "p",
            properties: {},
            children: [{ type: "text", value: "他说「可以」。" }],
          },
        ],
      },
    ],
  };

  rehypeStraightQuotesInBlockquote()(tree);
  assert.equal(
    tree.children[0].children[0].children[0].value,
    "他说「可以」。"
  );
});

test("this post's prompt Markdown already uses ASCII quotes and apostrophes", () => {
  const post = fs.readFileSync(
    path.resolve(
      import.meta.dirname,
      "../src/data/blog/how-to-get-dangerously-good-with-ai-agents.md"
    ),
    "utf8"
  );
  const bodyStart = post.indexOf("![封面图");
  const body = bodyStart >= 0 ? post.slice(bodyStart) : post;
  const quotes = body
    .split("\n")
    .filter(line => line.startsWith(">"))
    .join("\n");
  assert.doesNotMatch(quotes, /[\u2018\u2019\u201C\u201D]/);
  assert.match(quotes, /I'd put my name on this/);
  assert.match(quotes, /can't be undone/);
  assert.match(quotes, /"Friday's update"/);
  assert.match(quotes, /"Excited to share"/);
});
