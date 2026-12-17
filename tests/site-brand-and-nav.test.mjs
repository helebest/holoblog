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
  // Translated posts may quote placeholder domains verbatim inside code blocks.
  // Skip only the "example.com" check on those posts' own pages.
  const exampleComAllowedPages = new Set([
    "posts/rethinking-claude-code-best-practices/index.html",
  ]);
  for (const filePath of textOutputs) {
    const rel = path.relative(DIST, filePath).replaceAll("\\", "/");
    const content = fs.readFileSync(filePath, "utf8");
    for (const placeholder of forbiddenPlaceholders) {
      if (placeholder === "example.com" && exampleComAllowedPages.has(rel)) {
        continue;
      }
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
    /<link>https:\/\/blog\.i-am-holo\.top\/posts\/llm-knowledge-base\/<\/link>/
  );
  assert.doesNotMatch(rssXml, /\/posts\/hello-world\//);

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
  assert.match(
    sitemapXml,
    /<loc>https:\/\/blog\.i-am-holo\.top\/posts\/llm-knowledge-base\/<\/loc>/
  );
  assert.doesNotMatch(sitemapXml, /\/posts\/hello-world\//);
  assert.equal(
    fs.existsSync(path.join(DIST, "posts/hello-world/index.html")),
    false,
    "Draft post hello-world must not be published"
  );
  assert.doesNotMatch(sitemapXml, /\/posts\/manus-zhangtao-pku-talk\//);
  const manusHtml = readDist("posts/manus-zhangtao-pku-talk/index.html");
  assert.match(
    manusHtml,
    /<meta name="holoblog:source-type" content="reprint"/
  );
  assert.match(
    manusHtml,
    /<link rel="canonical" href="https:\/\/x\.com\/whereisvivien\/status\/2123103532182282353"/
  );
  assert.match(
    manusHtml,
    /<meta property="og:url" content="https:\/\/blog\.i-am-holo\.top\/posts\/manus-zhangtao-pku-talk\/"/
  );
  assert.match(
    manusHtml,
    /<meta (?:property|name)="twitter:url" content="https:\/\/blog\.i-am-holo\.top\/posts\/manus-zhangtao-pku-talk\/"/
  );

  const translatedSlugs = [
    "all-code-is-slop",
    "claude-code-shipping-guide",
    "uber-agent-skills-evals",
    "uber-software-factory-efficiency",
    "verification-engineering",
  ];
  for (const slug of translatedSlugs) {
    const postUrl = `https://blog.i-am-holo.top/posts/${slug}/`;
    const escapedUrl = postUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(
      sitemapXml,
      new RegExp(`<loc>${escapedUrl}</loc>`),
      `Expected translated post ${slug} in sitemap-0.xml`
    );
    const html = readDist(`posts/${slug}/index.html`);
    assert.match(
      html,
      /<meta name="holoblog:source-type" content="translation"/,
      `Expected source-type=translation on ${slug}`
    );
    assert.match(
      html,
      new RegExp(`<link rel="canonical" href="${escapedUrl}"`),
      `Expected self-referencing canonical on ${slug}`
    );
    assert.match(
      html,
      new RegExp(`<meta property="og:url" content="${escapedUrl}"`),
      `Expected local og:url on ${slug}`
    );
    assert.match(
      html,
      new RegExp(
        `<meta (?:property|name)="twitter:url" content="${escapedUrl}"`
      ),
      `Expected local twitter:url on ${slug}`
    );
  }
  const talkPhoto =
    manusHtml.match(/<img\b[^>]*x-2123103707294568448[^>]*>/)?.[0] ?? "";
  assert.match(talkPhoto, /alt="张涛在台上分享，背后的投影显示「全球化视野」"/);
  assert.match(talkPhoto, /loading="eager"/);
  assert.match(talkPhoto, /fetchpriority="high"/);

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
    /<meta property="og:url" content="https:\/\/blog\.i-am-holo\.top\/"/
  );
  assert.match(
    indexHtml,
    /<meta (?:property|name)="twitter:url" content="https:\/\/blog\.i-am-holo\.top\/"/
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
  assert.match(
    headerHtml,
    /<button\b[^>]*id="theme-btn"[^>]*aria-label="Switch to dark theme"/
  );
  assert.match(headerHtml, /whitespace-nowrap/);
  assert.equal(
    headerHtml.includes("https://blog.i-am-holo.top"),
    false,
    "Header navigation links must stay relative for preview deployments"
  );

  // Approved Home copy
  assert.match(
    indexHtml,
    /我在这里写 AI 智能体和软件工程方面的笔记，也把一些值得读的长文译成中文。/
  );
  assert.match(indexHtml, /最新文章在下面，想了解这个站点可以看/);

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

  // Footer text renders English "All rights reserved" with middots and RSS link
  const footerHtml = indexHtml.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.ok(footerHtml.length > 0, "Expected <footer> in dist/index.html");
  assert.match(
    footerHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    /(?:©|&#169;|&copy;) \d{4} Holo · All rights reserved · RSS/
  );
  assert.equal(
    footerHtml.includes("保留所有权利"),
    false,
    "Footer must not contain legacy Chinese rights text"
  );

  // 4. About page content updated cleanly & visible English H1s on index pages
  const aboutHtml = readDist("about/index.html");
  assert.match(aboutHtml, /Holo[’']s Blog/);
  assert.match(
    aboutHtml,
    /我是 Holo。这是我的个人中文博客，关注 AI 智能体和软件工程。/
  );
  assert.match(aboutHtml, /aria-current="page"/);
  assert.equal(
    aboutHtml.includes("请在"),
    false,
    "About page must not contain placeholder setup instructions"
  );

  for (const [relPath, heading] of [
    ["posts/index.html", "Posts"],
    ["tags/index.html", "Tags"],
    ["archives/index.html", "Archives"],
    ["search/index.html", "Search"],
    ["about/index.html", "About"],
  ]) {
    const pageHtml = readDist(relPath);
    const h1Tag = pageHtml.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? "";
    assert.ok(h1Tag.length > 0, `Expected <h1> in dist/${relPath}`);
    assert.equal(
      h1Tag.includes("sr-only"),
      false,
      `Expected visible <h1> in dist/${relPath}`
    );
    assert.ok(
      h1Tag.includes(heading),
      `Expected English <h1> "${heading}" in dist/${relPath}`
    );
  }

  // Tag breadcrumb uses display name instead of lowercased slug
  const aiTagHtml = readDist("tags/ai-智能体/index.html");
  assert.match(aiTagHtml, /aria-current="page"[^>]*>\s*AI 智能体\s*<\/span>/);

  // 5. Post detail page JSON-LD author/profile & shareLinks preserved
  const postHtml = readDist("posts/llm-knowledge-base/index.html");
  assert.match(
    postHtml,
    /<link rel="canonical" href="https:\/\/blog\.i-am-holo\.top\/posts\/llm-knowledge-base\/"/
  );
  assert.match(
    postHtml,
    /<meta property="og:url" content="https:\/\/blog\.i-am-holo\.top\/posts\/llm-knowledge-base\/"/
  );
  assert.match(
    postHtml,
    /<meta (?:property|name)="twitter:url" content="https:\/\/blog\.i-am-holo\.top\/posts\/llm-knowledge-base\/"/
  );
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

  assert.match(
    postHtml,
    /<button\b[^>]*\bpopovertarget="toc-popover"[^>]*>[\s\S]*?<article\b[^>]*\bid="article"/,
    "The mobile TOC trigger must precede the article in the keyboard order"
  );
  assert.match(
    postHtml,
    /<article\b[^>]*\bdata-section-link-label="本节链接：\{\{heading\}\}"/,
    "The article must supply a localized name template for section links"
  );
});
