import assert from "node:assert/strict";
import test from "node:test";
import {
  isExternalSourceUrl,
  validatePostSource,
} from "../src/utils/postSource.ts";

const SITE = "https://blog.i-am-holo.top/";
const UBER_FACTORY_URL =
  "https://www.uber.com/us/en/blog/efficient-software-factory/";
const UBER_SKILLS_URL =
  "https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/";
const BLOG_URL = "https://martinfowler.com/articles/ai-engineering.html";
const ANTHROPIC_URL = "https://www.anthropic.com/engineering/post";
const X_URL = "https://x.com/whereisvivien/status/2123103532182282353";

test("isExternalSourceUrl accepts arbitrary external HTTP(S) URLs and rejects invalid or self-hosted URLs", () => {
  for (const valid of [
    UBER_FACTORY_URL,
    `${BLOG_URL}?version=1`,
    X_URL,
    "http://independent.example.org/notes/2026/",
  ]) {
    assert.equal(isExternalSourceUrl(valid, SITE), true, valid);
  }

  for (const invalid of [
    undefined,
    "",
    "   ",
    "https:publisher.invalid",
    "/original/",
    "ftp://publisher.invalid/original",
    "https://martinfowler.com/articles/foo.html#intro",
    `${UBER_FACTORY_URL}#`,
    "https://user:pass@publisher.invalid/original",
    "https://blog.i-am-holo.top/posts/hello-world/",
    "https://BLOG.I-AM-HOLO.TOP./posts/hello-world/",
  ]) {
    assert.equal(isExternalSourceUrl(invalid, SITE), false, String(invalid));
  }
});

test("accepts valid original, translation, and reprint metadata across external domains", () => {
  // Default original (no sourceType) and explicit original, including topic tags like 翻译
  assert.deepEqual(
    validatePostSource({ tags: ["随笔", "翻译", "机器翻译"] }, SITE),
    []
  );
  assert.deepEqual(
    validatePostSource(
      {
        sourceType: "original",
        author: "Guest Author",
        tags: ["工程实践"],
      },
      SITE
    ),
    []
  );

  // Valid translations from non-X and X sources
  for (const source of [UBER_FACTORY_URL, BLOG_URL, X_URL]) {
    assert.deepEqual(
      validatePostSource(
        {
          sourceType: "translation",
          translationOf: source,
          author: "Original Author",
          tags: ["工程实践", "译文"],
        },
        SITE
      ),
      [],
      source
    );
  }

  // Valid verbatim reprints from non-X and X sources
  for (const source of [UBER_SKILLS_URL, BLOG_URL, X_URL]) {
    assert.deepEqual(
      validatePostSource(
        {
          sourceType: "reprint",
          canonicalURL: source,
          author: "Original Author",
          tags: ["工程实践", "转载"],
        },
        SITE
      ),
      [],
      source
    );
  }
});

test("F1: rejects translation that also sets canonicalURL (non-X source)", () => {
  const issues = validatePostSource(
    {
      sourceType: "translation",
      translationOf: UBER_FACTORY_URL,
      canonicalURL: UBER_FACTORY_URL,
      author: "Uber Engineering",
      tags: ["工程实践", "译文"],
    },
    SITE
  );
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["canonicalURL"]);
  assert.match(issues[0].message, /translationOf/);
});

test("F2: rejects translation missing translationOf", () => {
  const issues = validatePostSource(
    {
      sourceType: "translation",
      author: "Martin Fowler",
      tags: ["工程实践", "译文"],
    },
    SITE
  );
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["translationOf"]);
});

test("F3: rejects translation with self-hosted or fragment translationOf", () => {
  for (const badUrl of [
    "https://blog.i-am-holo.top/posts/hello-world/",
    "https://martinfowler.com/articles/foo.html#intro",
    "ftp://martinfowler.com/articles/foo.html",
  ]) {
    const issues = validatePostSource(
      {
        sourceType: "translation",
        translationOf: badUrl,
        author: "Martin Fowler",
        tags: ["译文"],
      },
      SITE
    );
    assert.equal(issues.length, 1, badUrl);
    assert.deepEqual(issues[0].path, ["translationOf"]);
  }
});

test("F4: rejects external canonicalURL when sourceType is omitted (independent blog)", () => {
  const issues = validatePostSource(
    {
      canonicalURL: BLOG_URL,
      author: "Martin Fowler",
      tags: ["工程实践"],
    },
    SITE
  );
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["canonicalURL"]);
  assert.match(issues[0].message, /translation/);
  assert.match(issues[0].message, /reprint/);
});

test("F5: rejects legacy 转载 tag without explicit sourceType even for non-X URL", () => {
  const issues = validatePostSource(
    {
      canonicalURL: UBER_SKILLS_URL,
      author: "Uber Engineering",
      tags: ["AI 智能体", " 转载 "],
    },
    SITE
  );
  const paths = issues.map(issue => issue.path[0]);
  assert.ok(
    paths.includes("canonicalURL"),
    `Expected canonicalURL issue: ${paths}`
  );
  assert.ok(
    paths.includes("sourceType"),
    `Expected sourceType issue: ${paths}`
  );
});

test("F6: rejects translation tagged with 转载", () => {
  const issues = validatePostSource(
    {
      sourceType: "translation",
      translationOf: UBER_SKILLS_URL,
      author: "Uber Engineering",
      tags: ["AI 智能体", "转载"],
    },
    SITE
  );
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["tags"]);
  assert.match(issues[0].message, /译文/);
});

test("F7: rejects 译文 tag when sourceType is omitted", () => {
  const issues = validatePostSource(
    {
      tags: ["AI 智能体", "译文"],
    },
    SITE
  );
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["sourceType"]);
  assert.match(issues[0].message, /translation/);
});

test("F8: rejects reprint with missing, self-hosted, or non-HTTP(S) canonicalURL", () => {
  for (const badUrl of [
    undefined,
    "",
    "https://blog.i-am-holo.top/posts/manus/",
    "ftp://example.org/post",
    "https://example.org/post#sec",
  ]) {
    const issues = validatePostSource(
      {
        sourceType: "reprint",
        canonicalURL: badUrl,
        author: "Original Author",
        tags: ["转载"],
      },
      SITE
    );
    assert.equal(issues.length, 1, String(badUrl));
    assert.deepEqual(issues[0].path, ["canonicalURL"]);
  }
});

test("F9: rejects reprint with translationOf or 译文 tag", () => {
  const issues = validatePostSource(
    {
      sourceType: "reprint",
      canonicalURL: BLOG_URL,
      translationOf: BLOG_URL,
      author: "Martin Fowler",
      tags: ["工程实践", "译文"],
    },
    SITE
  );
  const paths = issues.map(issue => issue.path[0]);
  assert.ok(
    paths.includes("translationOf"),
    `Expected translationOf issue: ${paths}`
  );
  assert.ok(paths.includes("tags"), `Expected tags issue: ${paths}`);
});

test("F10: rejects translation or reprint missing explicit author", () => {
  const translationIssues = validatePostSource(
    {
      sourceType: "translation",
      translationOf: ANTHROPIC_URL,
      tags: ["译文"],
    },
    SITE
  );
  assert.equal(translationIssues.length, 1);
  assert.deepEqual(translationIssues[0].path, ["author"]);

  const reprintIssues = validatePostSource(
    {
      sourceType: "reprint",
      canonicalURL: BLOG_URL,
      author: "   ",
      tags: ["转载"],
    },
    SITE
  );
  assert.equal(reprintIssues.length, 1);
  assert.deepEqual(reprintIssues[0].path, ["author"]);
});

test("rejects translationOf on original post", () => {
  const issues = validatePostSource(
    {
      translationOf: UBER_FACTORY_URL,
      tags: ["工程实践"],
    },
    SITE
  );
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["translationOf"]);
});
