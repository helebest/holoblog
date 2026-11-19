import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

function readDist(relPath) {
  return fs.readFileSync(path.join(DIST, relPath), "utf8");
}

function decodeHtmlEntities(text) {
  return text
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

test("site domain, brand, socials, and navigation render as expected", () => {
  const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  try {
    execFileSync(pnpmCmd, ["build"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    const details = [error.stdout, error.stderr].filter(Boolean).join("\n");
    assert.fail(`pnpm build failed:\n${details}`);
  }

  // 1. No placeholder strings anywhere in generated HTML/XML/txt outputs
  const textOutputs = walkFiles(DIST).filter(
    f =>
      !f.includes(`${path.sep}pagefind${path.sep}`) &&
      (f.endsWith(".html") || f.endsWith(".xml") || f.endsWith(".txt"))
  );
  assert.ok(textOutputs.length > 0, "Expected built output files in dist/");

  const forbiddenPlaceholders = [
    "我的博客",
    "作者名",
    "example.com",
    "your-username",
    "author@example.com",
  ];
  for (const filePath of textOutputs) {
    const rel = path.relative(DIST, filePath).replaceAll("\\", "/");
    const content = fs.readFileSync(filePath, "utf8");
    for (const placeholder of forbiddenPlaceholders) {
      assert.equal(
        content.includes(placeholder),
        false,
        `Found forbidden placeholder "${placeholder}" in dist/${rel}`
      );
    }
  }

  // 2. Canonical, sitemap, robots.txt, and RSS point to https://blog.i-am-holo.top
  const rssXml = readDist("rss.xml");
  assert.match(rssXml, /<title>Holo(&apos;|')s Blog<\/title>/);
  assert.match(rssXml, /<link>https:\/\/blog\.i-am-holo\.top\/<\/link>/);
  assert.match(
    rssXml,
    /<link>https:\/\/blog\.i-am-holo\.top\/posts\/hello-world\/<\/link>/
  );

  const robotsTxt = readDist("robots.txt");
  assert.match(
    robotsTxt,
    /Sitemap:\s*https:\/\/blog\.i-am-holo\.top\/sitemap-index\.xml/
  );

  const sitemapXml = readDist("sitemap-0.xml");
  assert.match(sitemapXml, /<loc>https:\/\/blog\.i-am-holo\.top\/<\/loc>/);
  assert.match(
    sitemapXml,
    /<loc>https:\/\/blog\.i-am-holo\.top\/about\/<\/loc>/
  );
  assert.match(
    sitemapXml,
    /<loc>https:\/\/blog\.i-am-holo\.top\/posts\/<\/loc>/
  );

  // 3. Homepage metadata, relative internal navigation, socials, and English nav
  const indexHtml = readDist("index.html");
  assert.equal(
    decodeHtmlEntities(indexHtml.match(/<title>([^<]+)<\/title>/)?.[1] ?? ""),
    "Holo's Blog"
  );
  assert.match(
    indexHtml,
    /<link rel="canonical" href="https:\/\/blog\.i-am-holo\.top\/"/
  );
  assert.match(
    indexHtml,
    /<meta property="og:site_name" content="Holo's Blog"/
  );
  assert.match(indexHtml, /<meta name="author" content="Holo"/);

  const headerHtml = indexHtml.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
  assert.ok(headerHtml.length > 0, "Expected <header> in dist/index.html");
  assert.match(headerHtml, /href="\/"[^>]*>Holo(&#39;|')s Blog<\/a>/);
  assert.match(headerHtml, /href="\/posts\/"[^>]*>Posts<\/a>/);
  assert.match(headerHtml, /href="\/tags\/"[^>]*>Tags<\/a>/);
  assert.match(headerHtml, /href="\/about\/"[^>]*>About<\/a>/);
  assert.match(headerHtml, /href="\/archives\/"[^>]*title="Archives"/);
  assert.match(headerHtml, /href="\/search\/"[^>]*title="Search"/);
  // Visible link labels in the header menu are English-only (a11y titles such
  // as the theme toggle may stay Chinese).
  const menuHtml =
    headerHtml.match(/<ul[^>]*id="menu-items"[\s\S]*?<\/ul>/)?.[0] ?? "";
  const menuLabels = [...menuHtml.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(
    ([, inner]) => inner.replace(/<[^>]+>/g, "").trim()
  );
  assert.ok(menuLabels.length >= 3, "Expected header menu links");
  for (const label of menuLabels) {
    assert.equal(
      /[\u4e00-\u9fff]/.test(label),
      false,
      `Header navigation label must be English-only, got "${label}"`
    );
  }
  assert.match(headerHtml, /whitespace-nowrap/);
  assert.equal(
    headerHtml.includes("https://blog.i-am-holo.top"),
    false,
    "Header navigation links must stay relative for preview deployments"
  );

  // Social links: real accounts only
  for (const socialUrl of [
    "https://x.com/helebest",
    "mailto:helebest@gmail.com",
    "https://github.com/helebest",
  ]) {
    assert.ok(
      indexHtml.includes(`href="${socialUrl}"`),
      `Expected social link ${socialUrl} in dist/index.html`
    );
  }

  // 4. Bilingual page titles & Chinese-only pages
  const pageTitleChecks = [
    {
      file: "posts/index.html",
      title: "文章 Posts | Holo's Blog",
      h1: "文章 Posts",
    },
    {
      file: "tags/index.html",
      title: "标签 Tags | Holo's Blog",
      h1: "标签 Tags",
    },
    {
      file: "tags/随笔/index.html",
      title: "标签 Tag：随笔 | Holo's Blog",
      h1: "标签 Tag：随笔",
    },
    {
      file: "about/index.html",
      title: "关于 About | Holo's Blog",
      h1: "关于 About",
    },
    {
      file: "archives/index.html",
      title: "归档 | Holo's Blog",
      h1: "归档",
    },
    {
      file: "search/index.html",
      title: "搜索 | Holo's Blog",
      h1: "搜索",
    },
  ];

  for (const { file, title, h1 } of pageTitleChecks) {
    const html = readDist(file);
    assert.equal(
      decodeHtmlEntities(html.match(/<title>([^<]+)<\/title>/)?.[1] ?? ""),
      title,
      `Unexpected <title> in dist/${file}`
    );
    assert.equal(
      html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.trim(),
      h1,
      `Unexpected <h1> in dist/${file}`
    );
  }

  // 5. About page content updated cleanly
  const aboutHtml = readDist("about/index.html");
  assert.match(aboutHtml, /Holo[’']s Blog/);
  assert.match(aboutHtml, /<strong>Holo<\/strong>/);
  assert.equal(
    aboutHtml.includes("请在"),
    false,
    "About page must not contain placeholder setup instructions"
  );

  // 6. Post detail page JSON-LD author/profile & shareLinks preserved
  const postHtml = readDist("posts/hello-world/index.html");
  const ldJsonRaw = postHtml.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
  )?.[1];
  assert.ok(ldJsonRaw, "Expected JSON-LD block in post detail page");
  const ldJson = JSON.parse(ldJsonRaw);
  assert.deepEqual(ldJson.author, [
    {
      "@type": "Person",
      name: "Holo",
      url: "https://blog.i-am-holo.top/about",
    },
  ]);
  assert.match(postHtml, /https:\/\/x\.com\/intent\/post\?url=/);
  assert.match(postHtml, /https:\/\/t\.me\/share\/url\?url=/);
  assert.match(postHtml, /mailto:\?subject=分享这篇文章&amp;body=/);
});
