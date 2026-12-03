import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import {
  MAX_POST_IMAGE_WIDTH,
  POST_IMAGE_QUALITY,
  POST_IMAGE_SIZES,
  POST_IMAGE_WIDTHS,
  rehypeLeadImage,
} from "../src/utils/rehypeLeadImage.js";
import {
  EXPECTED_HEADERS_RULE,
  verifyImageVariants,
} from "../scripts/check-image-variants.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");

async function createSolidImage(filePath, width, height, format = "png") {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const img = sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 64, g: 128, b: 192 },
    },
  });
  if (format === "webp") {
    await img.webp({ quality: 70 }).toFile(filePath);
  } else if (format === "jpeg") {
    await img.jpeg({ quality: 80 }).toFile(filePath);
  } else {
    await img.png().toFile(filePath);
  }
}

test("public/_headers contains exactly the /_astro/* 7-day immutable cache rule", () => {
  const headersPath = path.join(REPO_ROOT, "public", "_headers");
  assert.equal(
    fs.existsSync(headersPath),
    true,
    "public/_headers should exist"
  );

  const content = fs
    .readFileSync(headersPath, "utf8")
    .replace(/\r\n/g, "\n")
    .trim();

  assert.equal(content, EXPECTED_HEADERS_RULE);
  assert.equal(content.includes("max-age=604800"), true);
  assert.equal(content.includes("immutable"), true);
  assert.equal(content.includes("/videos"), false);
});

test("post image constants and astro.config.ts match approved widths and WebP q70 config", () => {
  assert.deepEqual(POST_IMAGE_WIDTHS, [480, 768, 1200, 1600]);
  assert.equal(MAX_POST_IMAGE_WIDTH, 1600);
  assert.equal(POST_IMAGE_QUALITY, 70);
  assert.equal(POST_IMAGE_SIZES, "(max-width: 768px) 100vw, 768px");

  const astroConfig = fs.readFileSync(
    path.join(REPO_ROOT, "astro.config.ts"),
    "utf8"
  );
  assert.match(astroConfig, /sharpImageService\(/);
  assert.match(astroConfig, /breakpoints:\s*POST_IMAGE_WIDTHS/);
  assert.match(astroConfig, /webp:\s*\{\s*quality:\s*POST_IMAGE_QUALITY/);
});

test("rehypeLeadImage handles pre-rehypeImages Markdown nodes via localImagePaths without polluting non-Astro imgs", async t => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "holoblog-md-test-"));
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));

  const widePath = path.join(tempDir, "assets", "wide.png");
  const narrowPath = path.join(tempDir, "assets", "narrow.png");
  await createSolidImage(widePath, 2680, 1508, "png");
  await createSolidImage(narrowPath, 844, 466, "png");

  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "img",
        properties: { src: "../assets/wide.png", alt: "Lead" },
      },
      {
        type: "element",
        tagName: "img",
        properties: { src: "../assets/narrow.png", alt: "Body" },
      },
      {
        type: "element",
        tagName: "img",
        properties: { src: "/static/banner.png", alt: "Static" },
      },
    ],
  };

  const file = {
    path: path.join(tempDir, "blog", "post.md"),
    data: {
      astro: {
        frontmatter: {},
        localImagePaths: ["../assets/wide.png", "../assets/narrow.png"],
        remoteImagePaths: [],
      },
    },
  };

  await rehypeLeadImage()(tree, file);

  const wide = tree.children[0].properties;
  assert.deepEqual(wide.widths, [480, 768, 1200, 1600]);
  assert.equal(wide.width, 1600);
  assert.equal(wide.quality, 70);
  assert.equal(wide.sizes, "(max-width: 768px) 100vw, 768px");
  assert.equal(wide.loading, "eager");
  assert.equal(wide.fetchpriority, "high");
  assert.equal(wide.decoding, "sync");

  const narrow = tree.children[1].properties;
  assert.deepEqual(narrow.widths, [480, 768, 1200, 1600]);
  assert.equal(narrow.width, undefined);
  assert.equal(narrow.quality, 70);
  assert.equal(narrow.loading, undefined);

  const staticImg = tree.children[2].properties;
  assert.equal(staticImg.widths, undefined);
  assert.equal(staticImg.quality, undefined);
  assert.equal(staticImg.sizes, "(max-width: 768px) 100vw, 768px");
});

test("rehypeLeadImage caps wide images at 1600w, avoids upscaling narrow images, sets q70, and keeps lead-image attributes", async t => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "holoblog-img-test-"));
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));

  const widePath = path.join(tempDir, "assets", "wide.png");
  const narrowPath = path.join(tempDir, "assets", "narrow.png");
  await createSolidImage(widePath, 2400, 1200, "png");
  await createSolidImage(narrowPath, 844, 466, "png");

  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "img",
        properties: {
          __ASTRO_IMAGE_: JSON.stringify({
            src: "../assets/wide.png",
            alt: "Wide lead image",
            index: 0,
          }),
        },
      },
      {
        type: "element",
        tagName: "img",
        properties: {
          __ASTRO_IMAGE_: JSON.stringify({
            src: "../assets/narrow.png",
            alt: "Narrow body image",
            index: 0,
          }),
        },
      },
      {
        type: "element",
        tagName: "img",
        properties: {
          __ASTRO_IMAGE_: JSON.stringify({
            src: "../assets/diagram.svg",
            alt: "SVG diagram",
            index: 0,
          }),
        },
      },
    ],
  };

  const file = {
    path: path.join(tempDir, "blog", "post.md"),
    data: { astro: { frontmatter: {} } },
  };

  await rehypeLeadImage()(tree, file);

  const wide = JSON.parse(tree.children[0].properties.__ASTRO_IMAGE_);
  assert.deepEqual(wide.widths, [480, 768, 1200, 1600]);
  assert.equal(wide.width, 1600);
  assert.equal(wide.quality, 70);
  assert.equal(wide.sizes, "(max-width: 768px) 100vw, 768px");
  assert.equal(wide.priority, true);
  assert.equal(wide.loading, "eager");
  assert.equal(wide.fetchpriority, "high");
  assert.equal(wide.decoding, "sync");

  const narrow = JSON.parse(tree.children[1].properties.__ASTRO_IMAGE_);
  assert.deepEqual(narrow.widths, [480, 768, 1200, 1600]);
  assert.equal(narrow.width, undefined);
  assert.equal(narrow.quality, 70);
  assert.equal(narrow.sizes, "(max-width: 768px) 100vw, 768px");
  assert.equal(narrow.loading, undefined);
  assert.equal(narrow.fetchpriority, undefined);

  const svg = JSON.parse(tree.children[2].properties.__ASTRO_IMAGE_);
  assert.equal(svg.widths, undefined);
  assert.equal(svg.width, undefined);
  assert.equal(svg.quality, undefined);
  assert.equal(svg.sizes, "(max-width: 768px) 100vw, 768px");
});

test("rehypeLeadImage skips lead promotion when frontmatter cover is present", async () => {
  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "img",
        properties: {
          __ASTRO_IMAGE_: JSON.stringify({
            src: "https://example.com/photo.jpg",
            alt: "Body image",
            index: 0,
          }),
        },
      },
    ],
  };

  await rehypeLeadImage()(tree, {
    data: { astro: { frontmatter: { cover: "./cover.jpg" } } },
  });

  const body = JSON.parse(tree.children[0].properties.__ASTRO_IMAGE_);
  assert.equal(body.priority, undefined);
  assert.equal(body.loading, undefined);
  assert.equal(body.fetchpriority, undefined);
  assert.deepEqual(body.widths, [480, 768, 1200, 1600]);
  assert.equal(body.quality, 70);
});

test("verifyImageVariants passes for <=1600px variants + valid _headers (allowing raw og:image) and fails on violations", async t => {
  const distDir = fs.mkdtempSync(path.join(os.tmpdir(), "holoblog-dist-test-"));
  t.after(() => fs.rmSync(distDir, { recursive: true, force: true }));

  fs.writeFileSync(
    path.join(distDir, "_headers"),
    `${EXPECTED_HEADERS_RULE}\n`,
    "utf8"
  );
  await createSolidImage(
    path.join(distDir, "_astro", "post_1600.webp"),
    1600,
    900,
    "webp"
  );
  await createSolidImage(
    path.join(distDir, "_astro", "cover.abc.jpg"),
    2400,
    1200,
    "jpeg"
  );
  fs.mkdirSync(path.join(distDir, "posts", "demo"), { recursive: true });
  fs.writeFileSync(
    path.join(distDir, "posts", "demo", "index.html"),
    `<!doctype html><html><head><meta property="og:image" content="https://blog.i-am-holo.top/_astro/cover.abc.jpg"></head><body><img src="/_astro/post_1600.webp" srcset="/_astro/post_1600.webp 1600w"></body></html>`,
    "utf8"
  );

  const okResult = await verifyImageVariants(distDir);
  assert.deepEqual(okResult.errors, []);
  assert.equal(okResult.checkedCount, 1);
  assert.equal(okResult.skippedOgCount, 1);

  // Violation 1: oversized WebP variant (>1600px)
  const oversizedPath = path.join(distDir, "_astro", "too-wide.webp");
  await createSolidImage(oversizedPath, 1800, 900, "webp");
  const wideResult = await verifyImageVariants(distDir);
  assert.equal(wideResult.errors.length, 1);
  assert.match(wideResult.errors[0], /too-wide\.webp.*1800px/);
  fs.rmSync(oversizedPath);

  // Violation 2: wrong _headers rule
  fs.writeFileSync(
    path.join(distDir, "_headers"),
    "/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n",
    "utf8"
  );
  const badHeadersResult = await verifyImageVariants(distDir);
  assert.equal(badHeadersResult.errors.length, 1);
  assert.match(badHeadersResult.errors[0], /_headers/);
});
