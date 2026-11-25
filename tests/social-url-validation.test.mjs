import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { validateSocialUrls } from "../src/utils/validateSocialUrls.ts";

const SITE = new URL("https://blog.i-am-holo.top/");
const SITE_WITH_BASE = new URL("https://blog.i-am-holo.top/blog/");
const EXTERNAL_X_URL = "https://x.com/UberEng/status/2093444169037762840";
const EXTERNAL_UBER_URL =
  "https://www.uber.com/us/en/blog/efficient-software-factory/";

function fixture(t, siteRoot = SITE) {
  const dir = mkdtempSync(`${tmpdir()}${sep}holoblog-social-url-`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const outDir = pathToFileURL(`${dir}${sep}`);

  return {
    writePage(path, head) {
      const file = new URL(`${path}index.html`, outDir);
      mkdirSync(dirname(fileURLToPath(file)), { recursive: true });
      writeFileSync(file, `<html><head>${head}</head><body></body></html>`);
      return file;
    },
    validate: (...pages) => validateSocialUrls(outDir, siteRoot, pages),
  };
}

function metaHead({ canonical, ogUrl, twitterUrl, twitterAttr = "property" }) {
  return [
    canonical ? `<link rel="canonical" href="${canonical}">` : "",
    ogUrl !== undefined ? `<meta property="og:url" content="${ogUrl}">` : "",
    twitterUrl !== undefined
      ? `<meta ${twitterAttr}="twitter:url" content="${twitterUrl}">`
      : "",
  ].join("");
}

test("accepts repost with external canonical when og:url and twitter:url point to the local page", t => {
  const site = fixture(t);
  const repostUrl =
    "https://blog.i-am-holo.top/posts/uber-software-factory-efficiency/";
  const repost = site.writePage(
    "posts/uber-software-factory-efficiency/",
    metaHead({
      canonical: EXTERNAL_X_URL,
      ogUrl: repostUrl,
      twitterUrl: repostUrl,
    })
  );

  site.validate(repost);
});

test("accepts original post where canonical, og:url, and twitter:url all match the local page", t => {
  const site = fixture(t);
  const postUrl = "https://blog.i-am-holo.top/posts/hello-world/";
  const post = site.writePage(
    "posts/hello-world/",
    metaHead({
      canonical: postUrl,
      ogUrl: postUrl,
      twitterUrl: postUrl,
    })
  );
  const home = site.writePage(
    "",
    metaHead({
      canonical: SITE.href,
      ogUrl: SITE.href,
      twitterUrl: SITE.href,
      twitterAttr: "name",
    })
  );

  site.validate(home, post);
});

test("fails when a repost binds og:url or twitter:url to the external canonical URL", t => {
  const site = fixture(t);
  const repostUrl =
    "https://blog.i-am-holo.top/posts/uber-software-factory-efficiency/";
  const bothExternal = site.writePage(
    "posts/uber-software-factory-efficiency/",
    metaHead({
      canonical: EXTERNAL_X_URL,
      ogUrl: EXTERNAL_X_URL,
      twitterUrl: EXTERNAL_X_URL,
    })
  );
  const onlyTwitterExternal = site.writePage(
    "posts/manus-zhangtao-pku-talk/",
    metaHead({
      canonical: EXTERNAL_X_URL,
      ogUrl: "https://blog.i-am-holo.top/posts/manus-zhangtao-pku-talk/",
      twitterUrl: EXTERNAL_X_URL,
    })
  );

  assert.throws(
    () => site.validate(bothExternal, onlyTwitterExternal),
    error => {
      assert.match(
        error.message,
        new RegExp(
          `${repostUrl}: og:url points to ${EXTERNAL_X_URL}, expected ${repostUrl}`
        )
      );
      assert.match(
        error.message,
        new RegExp(
          `${repostUrl}: twitter:url points to ${EXTERNAL_X_URL}, expected ${repostUrl}`
        )
      );
      assert.match(
        error.message,
        /posts\/manus-zhangtao-pku-talk\/: twitter:url points to https:\/\/x\.com\//
      );
      return true;
    }
  );
});

test("fails when og:url or twitter:url is relative, missing trailing slash, missing, or duplicated", t => {
  const site = fixture(t, SITE_WITH_BASE);
  const relative = site.writePage(
    "posts/relative/",
    metaHead({
      canonical: EXTERNAL_X_URL,
      ogUrl: "/blog/posts/relative/",
      twitterUrl: "https://blog.i-am-holo.top/blog/posts/relative",
    })
  );
  const missingAndDuplicate = site.writePage(
    "posts/broken/",
    '<meta property="twitter:url" content="https://blog.i-am-holo.top/blog/posts/broken/">' +
      '<meta name="twitter:url" content="https://blog.i-am-holo.top/blog/posts/broken/">'
  );

  assert.throws(
    () => site.validate(relative, missingAndDuplicate),
    error => {
      assert.match(
        error.message,
        /posts\/relative\/: og:url must be a full HTTP\(S\) URL/
      );
      assert.match(
        error.message,
        /posts\/relative\/: twitter:url points to https:\/\/blog\.i-am-holo\.top\/blog\/posts\/relative, expected https:\/\/blog\.i-am-holo\.top\/blog\/posts\/relative\//
      );
      assert.match(
        error.message,
        /posts\/broken\/: expected one og:url meta tag in <head>, found 0/
      );
      assert.match(
        error.message,
        /posts\/broken\/: expected one twitter:url meta tag in <head>, found 2/
      );
      return true;
    }
  );
});

test("F14: enforces local og:url and twitter:url for non-X external sources as well", t => {
  const site = fixture(t);
  const pageUrl =
    "https://blog.i-am-holo.top/posts/uber-software-factory-efficiency/";
  const validNonX = site.writePage(
    "posts/uber-software-factory-efficiency/",
    metaHead({
      canonical: EXTERNAL_UBER_URL,
      ogUrl: pageUrl,
      twitterUrl: pageUrl,
    })
  );
  site.validate(validNonX);

  const invalidNonX = site.writePage(
    "posts/uber-software-factory-efficiency/",
    metaHead({
      canonical: pageUrl,
      ogUrl: EXTERNAL_UBER_URL,
      twitterUrl: EXTERNAL_UBER_URL,
    })
  );
  assert.throws(
    () => site.validate(invalidNonX),
    error => {
      assert.match(
        error.message,
        new RegExp(
          `${pageUrl}: og:url points to ${EXTERNAL_UBER_URL}, expected ${pageUrl}`
        )
      );
      assert.match(
        error.message,
        new RegExp(
          `${pageUrl}: twitter:url points to ${EXTERNAL_UBER_URL}, expected ${pageUrl}`
        )
      );
      return true;
    }
  );
});
