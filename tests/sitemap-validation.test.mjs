import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import {
  isExternalSourceUrl,
  POST_SOURCE_META_NAME,
} from "../src/utils/postSource.ts";
import { validateSitemap } from "../src/utils/validateSitemap.ts";

const SITE = new URL("https://blog.i-am-holo.top/blog/");
const ORIGINAL = "https://publisher.invalid/original";
const UBER_BLOG = "https://www.uber.com/us/en/blog/efficient-software-factory/";
const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

function fixture(t) {
  const dir = mkdtempSync(`${tmpdir()}${sep}holoblog-sitemap-`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const outDir = pathToFileURL(`${dir}${sep}`);

  function write(relative, contents) {
    const file = new URL(relative, outDir);
    mkdirSync(dirname(fileURLToPath(file)), { recursive: true });
    writeFileSync(file, contents);
    return file;
  }

  return {
    writePage(path, head) {
      return write(
        `${path}index.html`,
        `<html><head>${head}</head><body></body></html>`
      );
    },
    writeSitemaps(...parts) {
      const maps = parts.map((paths, i) => {
        const name = `sitemap-${i}.xml`;
        const entries = paths.map(
          path => `<url><loc>${new URL(path, SITE)}</loc></url>`
        );
        write(name, `<urlset ${NS}>${entries.join("")}</urlset>`);
        return `<sitemap><loc>${new URL(name, SITE)}</loc></sitemap>`;
      });
      write(
        "sitemap-index.xml",
        `<sitemapindex ${NS}>${maps.join("")}</sitemapindex>`
      );
    },
    validate: (...posts) => validateSitemap(outDir, SITE, posts),
  };
}

function canonical(href) {
  return `<link href='${href}' rel='canonical'>`;
}

function sourceTypeMeta(type) {
  return `<meta name="${POST_SOURCE_META_NAME}" content="${type}">`;
}

function postHead(href, sourceType) {
  return canonical(href) + (sourceType ? sourceTypeMeta(sourceType) : "");
}

test("validates every referenced sitemap and accepts original, translation, and external reprint posts", async t => {
  const site = fixture(t);
  site.writeSitemaps(
    [""],
    ["posts/%E9%9A%8F%E7%AC%94/", "posts/uber-translation/"]
  );
  site.writePage("", canonical(SITE));
  const original = site.writePage(
    "posts/%E9%9A%8F%E7%AC%94/",
    postHead("./", "original")
  );
  const translation = site.writePage(
    "posts/uber-translation/",
    postHead("./", "translation")
  );
  const reprint = site.writePage(
    "posts/repost/",
    postHead(ORIGINAL, "reprint")
  );
  const uberReprint = site.writePage(
    "posts/uber-reprint/",
    postHead(UBER_BLOG, "reprint")
  );
  await site.validate(original, translation, reprint, uberReprint);
});

test("reports mismatched, missing, and duplicate canonicals and a missing HTML file", async t => {
  const site = fixture(t);
  site.writeSitemaps(
    ["posts/repost/", "posts/alternate/"],
    ["no-canonical/", "double/", "gone/"]
  );
  site.writePage("posts/repost/", postHead(ORIGINAL, "reprint"));
  site.writePage(
    "posts/alternate/",
    postHead(new URL("posts/original/", SITE), "original")
  );
  site.writePage("no-canonical/", "<!-- <link rel='canonical' href='./'> -->");
  site.writePage("double/", canonical("./") + canonical("./"));

  await assert.rejects(site.validate(), error => {
    assert.match(
      error.message,
      /posts\/repost\/: listed in Sitemap, canonical points to https:\/\/publisher\.invalid\/original/
    );
    assert.match(
      error.message,
      /posts\/alternate\/: listed in Sitemap.*posts\/original\//
    );
    assert.match(
      error.message,
      /no-canonical\/: expected one canonical in <head>, found 0/
    );
    assert.match(
      error.message,
      /double\/: expected one canonical in <head>, found 2/
    );
    assert.match(error.message, /gone\/: ENOENT/);
    return true;
  });
});

test("F11 & F12: reports a translation with external canonical or omitted from the sitemap", async t => {
  const site = fixture(t);
  site.writeSitemaps([""]);
  site.writePage("", canonical(SITE));
  const omittedOriginal = site.writePage(
    "posts/omitted-original/",
    postHead("./", "original")
  );
  const omittedTranslation = site.writePage(
    "posts/omitted-translation/",
    postHead("./", "translation")
  );
  const externalTranslation = site.writePage(
    "posts/external-translation/",
    postHead(UBER_BLOG, "translation")
  );

  await assert.rejects(
    site.validate(omittedOriginal, omittedTranslation, externalTranslation),
    error => {
      assert.match(
        error.message,
        /posts\/omitted-original\/: original post is missing from Sitemap/
      );
      assert.match(
        error.message,
        /posts\/omitted-translation\/: translation post is missing from Sitemap/
      );
      assert.match(
        error.message,
        /posts\/external-translation\/: translation post must emit self-referencing canonical, got https:\/\/www\.uber\.com\/us\/en\/blog\/efficient-software-factory\//
      );
      assert.match(
        error.message,
        /posts\/external-translation\/: translation post is missing from Sitemap/
      );
      return true;
    }
  );
});

test("F13: reports a reprint with self-referencing canonical or listed in the sitemap", async t => {
  const site = fixture(t);
  site.writeSitemaps(["", "posts/self-reprint/", "posts/listed-reprint/"]);
  site.writePage("", canonical(SITE));
  const selfReprint = site.writePage(
    "posts/self-reprint/",
    postHead("./", "reprint")
  );
  const unlistedSelfReprint = site.writePage(
    "posts/unlisted-self-reprint/",
    postHead("./", "reprint")
  );
  const listedReprint = site.writePage(
    "posts/listed-reprint/",
    postHead(UBER_BLOG, "reprint")
  );

  await assert.rejects(
    site.validate(selfReprint, unlistedSelfReprint, listedReprint),
    error => {
      assert.match(
        error.message,
        /posts\/self-reprint\/: reprint post must emit an external canonical URL/
      );
      assert.match(
        error.message,
        /posts\/self-reprint\/: reprint post must not be listed in Sitemap/
      );
      assert.match(
        error.message,
        /posts\/unlisted-self-reprint\/: reprint post must emit an external canonical URL/
      );
      assert.match(
        error.message,
        /posts\/listed-reprint\/: reprint post must not be listed in Sitemap/
      );
      return true;
    }
  );
});

test("reports missing or invalid source-type metadata on published posts", async t => {
  const site = fixture(t);
  site.writeSitemaps(["", "posts/missing-meta/", "posts/invalid-meta/"]);
  site.writePage("", canonical(SITE));
  const missing = site.writePage("posts/missing-meta/", canonical("./"));
  const invalid = site.writePage(
    "posts/invalid-meta/",
    postHead("./", "unknown")
  );

  await assert.rejects(site.validate(missing, invalid), error => {
    assert.match(
      error.message,
      /posts\/missing-meta\/: expected one holoblog:source-type meta tag in <head>, found 0/
    );
    assert.match(
      error.message,
      /posts\/invalid-meta\/: invalid holoblog:source-type "unknown"/
    );
    return true;
  });
});

test("external source URL must be a complete external HTTP(S) URL without a fragment", () => {
  assert.equal(isExternalSourceUrl(`${ORIGINAL}?version=1`, SITE.href), true);
  assert.equal(isExternalSourceUrl(UBER_BLOG, SITE.href), true);

  for (const value of [
    undefined,
    "",
    "https:publisher.invalid",
    "/original/",
    "ftp://publisher.invalid/original",
    `${ORIGINAL}#section`,
    new URL("posts/repost/", SITE).href,
  ]) {
    assert.equal(isExternalSourceUrl(value, SITE.href), false, String(value));
  }
});

test("Astro rejects legacy 转载 post missing sourceType and translation setting canonicalURL", t => {
  const dir = mkdtempSync(
    fileURLToPath(new URL("../src/data/blog/seo-repost-test-", import.meta.url))
  );
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(
    `${dir}${sep}legacy-repost.md`,
    `---
title: Legacy repost fixture
description: Fixture tagged 转载 without sourceType
pubDatetime: 2026-01-01T12:00:00+08:00
author: Uber Engineering
canonicalURL: https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/
tags:
  - " 转载 "
---
Test body.
`
  );
  writeFileSync(
    `${dir}${sep}translation-with-canonical.md`,
    `---
title: Translation canonical fixture
description: Fixture with translation sourceType and canonicalURL
pubDatetime: 2026-01-01T12:00:00+08:00
author: Uber Engineering
sourceType: translation
translationOf: https://www.uber.com/us/en/blog/efficient-software-factory/
canonicalURL: https://www.uber.com/us/en/blog/efficient-software-factory/
tags:
  - 译文
---
Test body.
`
  );

  const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  const result = spawnSync(pnpm, ["astro", "sync"], { encoding: "utf8" });
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  assert.equal(result.error, undefined);
  assert.notEqual(result.status, 0, output);
  assert.match(output, /legacy-repost|translation-with-canonical/);
  assert.match(output, /sourceType|translationOf|canonicalURL/);
});
