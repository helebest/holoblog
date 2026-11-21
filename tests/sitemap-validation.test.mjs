import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { isOriginalCanonical } from "../src/utils/repostCanonical.ts";
import { validateSitemap } from "../src/utils/validateSitemap.ts";

const SITE = new URL("https://blog.i-am-holo.top/blog/");
const ORIGINAL = "https://publisher.invalid/original";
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

test("validates every referenced sitemap and accepts a repost omitted from the sitemap", async t => {
  const site = fixture(t);
  site.writeSitemaps([""], ["posts/%E9%9A%8F%E7%AC%94/"]);
  site.writePage("", canonical(SITE));
  const original = site.writePage("posts/%E9%9A%8F%E7%AC%94/", canonical("./"));
  const repost = site.writePage("posts/repost/", canonical(ORIGINAL));
  await site.validate(original, repost);
});

test("reports mismatched, missing, and duplicate canonicals and a missing HTML file", async t => {
  const site = fixture(t);
  site.writeSitemaps(
    ["posts/repost/", "posts/alternate/"],
    ["no-canonical/", "double/", "gone/"]
  );
  site.writePage("posts/repost/", canonical(ORIGINAL));
  site.writePage(
    "posts/alternate/",
    canonical(new URL("posts/original/", SITE))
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

test("reports a published self-canonical post omitted from the sitemap", async t => {
  const site = fixture(t);
  site.writeSitemaps([""]);
  site.writePage("", canonical(SITE));
  const post = site.writePage("posts/omitted/", canonical("./"));
  await assert.rejects(
    site.validate(post),
    /posts\/omitted\/: published post points to itself and is missing from Sitemap/
  );
});

test("repost canonical must be a complete external HTTP(S) URL without a fragment", () => {
  assert.equal(isOriginalCanonical(`${ORIGINAL}?version=1`, SITE.href), true);

  for (const value of [
    undefined,
    "",
    "https:publisher.invalid",
    "/original/",
    "ftp://publisher.invalid/original",
    `${ORIGINAL}#section`,
    new URL("posts/repost/", SITE).href,
  ]) {
    assert.equal(isOriginalCanonical(value, SITE.href), false, String(value));
  }
});

test("Astro rejects a post tagged 转载 with a missing canonicalURL", t => {
  const dir = mkdtempSync(
    fileURLToPath(new URL("../src/data/blog/seo-repost-test-", import.meta.url))
  );
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(
    `${dir}${sep}missing-canonical.md`,
    `---
title: SEO test entry
description: Fixture with no original canonical URL
pubDatetime: 2026-01-01T12:00:00+08:00
tags:
  - " 转载 "
---
Test body.
`
  );

  const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  const result = spawnSync(pnpm, ["astro", "sync"], { encoding: "utf8" });
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  assert.equal(result.error, undefined);
  assert.notEqual(result.status, 0, output);
  assert.match(output, /missing-canonical/);
  assert.match(output, /canonicalURL.*标记为「转载」的文章必须填写站外原文/s);
});
