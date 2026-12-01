import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();

const POST_FIXTURES = [
  {
    relPath: "src/data/blog/_private/test-root-private.md",
    slug: "test-root-private",
    title: "[TEST FIXTURE] Root Private Dir Secret",
    token: "HOLOBLOG_TEST_SECRET_ROOT_PRIVATE_DIR",
    tag: "holoblog-test-private-root",
  },
  {
    relPath:
      "src/data/blog/test-fixture-nested/_private/test-nested-private.md",
    slug: "test-nested-private",
    title: "[TEST FIXTURE] Nested Private Dir Secret",
    token: "HOLOBLOG_TEST_SECRET_NESTED_PRIVATE_DIR",
    tag: "holoblog-test-private-nested",
  },
  {
    relPath: "src/data/blog/_private/deep/test-deep-private.mdx",
    slug: "test-deep-private",
    title: "[TEST FIXTURE] Deep Private Dir MDX Secret",
    token: "HOLOBLOG_TEST_SECRET_DEEP_PRIVATE_MDX",
    tag: "holoblog-test-private-deep",
  },
  {
    relPath: "src/data/blog/_test-root-underscore.md",
    slug: "_test-root-underscore",
    title: "[TEST FIXTURE] Root Underscore File Secret",
    token: "HOLOBLOG_TEST_SECRET_ROOT_UNDERSCORE_FILE",
    tag: "holoblog-test-underscore-root",
  },
  {
    relPath: "src/data/blog/test-fixture-nested/_test-nested-underscore.md",
    slug: "_test-nested-underscore",
    title: "[TEST FIXTURE] Nested Underscore File Secret",
    token: "HOLOBLOG_TEST_SECRET_NESTED_UNDERSCORE_FILE",
    tag: "holoblog-test-underscore-nested",
  },
];

const PAGE_FIXTURES = [
  {
    relPath: "src/content/pages/_private/test-private-page.md",
    slug: "test-private-page",
    title: "[TEST FIXTURE] Private Page Dir Secret",
    token: "HOLOBLOG_TEST_SECRET_PRIVATE_PAGE_DIR",
  },
  {
    relPath: "src/content/pages/_test-underscore-page.md",
    slug: "_test-underscore-page",
    title: "[TEST FIXTURE] Underscore Page File Secret",
    token: "HOLOBLOG_TEST_SECRET_UNDERSCORE_PAGE_FILE",
  },
];

const ALL_FIXTURES = [...POST_FIXTURES, ...PAGE_FIXTURES];

function renderPostMarkdown({ title, token, tag }) {
  return [
    "---",
    `title: "${title}"`,
    "pubDatetime: 2026-01-01T12:00:00+08:00",
    "draft: false",
    "tags:",
    `  - ${tag}`,
    `description: "Private fixture description ${token}"`,
    "---",
    "",
    `Private fixture body content: ${token}.`,
    "",
  ].join("\n");
}

function renderPageMarkdown({ title, token }) {
  return [
    "---",
    `title: "${title}"`,
    `description: "Private page fixture description ${token}"`,
    "---",
    "",
    `Private page fixture body content: ${token}.`,
    "",
  ].join("\n");
}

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

function ensureDirsTracked(dirPath, createdDirs) {
  const missing = [];
  let current = dirPath;
  while (current !== ROOT && !fs.existsSync(current)) {
    missing.push(current);
    current = path.dirname(current);
  }
  for (let i = missing.length - 1; i >= 0; i--) {
    fs.mkdirSync(missing[i]);
    createdDirs.push(missing[i]);
  }
}

test("underscore-prefixed directories and files are excluded from build outputs", () => {
  const createdFiles = [];
  const createdDirs = [];
  const distDir = path.join(ROOT, "dist");
  const publicPagefindDir = path.join(ROOT, "public/pagefind");
  let passed = false;

  for (const fixture of ALL_FIXTURES) {
    const absPath = path.join(ROOT, fixture.relPath);
    assert.equal(
      fs.existsSync(absPath),
      false,
      `Refusing to overwrite pre-existing file: ${fixture.relPath}`
    );
  }

  try {
    // Clear previous build/search outputs so stale fragments cannot pollute assertions
    fs.rmSync(distDir, { recursive: true, force: true });
    fs.rmSync(publicPagefindDir, { recursive: true, force: true });

    for (const fixture of POST_FIXTURES) {
      const absPath = path.join(ROOT, fixture.relPath);
      ensureDirsTracked(path.dirname(absPath), createdDirs);
      fs.writeFileSync(absPath, renderPostMarkdown(fixture), "utf8");
      createdFiles.push(absPath);
    }

    for (const fixture of PAGE_FIXTURES) {
      const absPath = path.join(ROOT, fixture.relPath);
      ensureDirsTracked(path.dirname(absPath), createdDirs);
      fs.writeFileSync(absPath, renderPageMarkdown(fixture), "utf8");
      createdFiles.push(absPath);
    }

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

    // 1. Verify Astro content loader data store excluded all private fixtures
    const dataStorePath = path.join(
      ROOT,
      "node_modules/.astro/data-store.json"
    );
    assert.equal(
      fs.existsSync(dataStorePath),
      true,
      "Expected Astro content data store to exist after build"
    );
    const dataStore = fs.readFileSync(dataStorePath, "utf8");
    assert.match(
      dataStore,
      /llm-knowledge-base/,
      "Expected normal post 'llm-knowledge-base' in content data store"
    );
    assert.match(
      dataStore,
      /"about"/,
      "Expected normal page 'about' in content data store"
    );
    for (const fixture of ALL_FIXTURES) {
      assert.equal(
        dataStore.includes(fixture.token),
        false,
        `Loader must not load fixture token ${fixture.token} (${fixture.relPath})`
      );
      assert.equal(
        dataStore.includes(fixture.title),
        false,
        `Loader must not load fixture title ${fixture.title} (${fixture.relPath})`
      );
      assert.equal(
        dataStore.includes(fixture.relPath),
        false,
        `Loader must not load fixture path ${fixture.relPath}`
      );
    }

    // 2. Verify normal post is published across detail page, lists, RSS, and search
    const publishedSlug = "llm-knowledge-base";
    const publishedTitle = "让 AI 替我维护知识库：从 Karpathy 的 LLM Wiki 说起";
    const normalDetailPath = path.join(
      distDir,
      `posts/${publishedSlug}/index.html`
    );
    assert.equal(
      fs.existsSync(normalDetailPath),
      true,
      `Expected normal post detail page /posts/${publishedSlug}/index.html`
    );
    const normalDetail = fs.readFileSync(normalDetailPath, "utf8");
    assert.match(normalDetail, /让 AI 替我维护知识库/);

    // Draft hello-world must stay excluded from build outputs
    assert.equal(
      fs.existsSync(path.join(distDir, "posts/hello-world/index.html")),
      false,
      "Draft post hello-world must not be generated in dist/"
    );

    // The home page shows only the newest `perIndex` posts and /posts/ is
    // paginated, so an older post is guaranteed only in the archive and on
    // some page of the paginated post list.
    const postListPages = fs
      .readdirSync(path.join(distDir, "posts"), { withFileTypes: true })
      .filter(entry => entry.isDirectory() && /^\d+$/.test(entry.name))
      .map(entry => `posts/${entry.name}/index.html`)
      .concat("posts/index.html")
      .filter(relPath => fs.existsSync(path.join(distDir, relPath)));
    const listingPage = postListPages.find(relPath =>
      new RegExp(`/posts/${publishedSlug}`).test(
        fs.readFileSync(path.join(distDir, relPath), "utf8")
      )
    );
    assert.ok(
      listingPage,
      `Expected /posts/${publishedSlug} link on a post list page (${postListPages.join(", ")})`
    );

    for (const listRelPath of [listingPage, "archives/index.html"]) {
      const html = fs.readFileSync(path.join(distDir, listRelPath), "utf8");
      assert.match(
        html,
        /让 AI 替我维护知识库/,
        `Expected published post title in dist/${listRelPath}`
      );
      assert.match(
        html,
        new RegExp(`/posts/${publishedSlug}`),
        `Expected /posts/${publishedSlug} link in dist/${listRelPath}`
      );
    }

    const rssXml = fs.readFileSync(path.join(distDir, "rss.xml"), "utf8");
    assert.match(
      rssXml,
      /让 AI 替我维护知识库/,
      "Expected published post title in dist/rss.xml"
    );
    assert.match(
      rssXml,
      new RegExp(`/posts/${publishedSlug}`),
      `Expected /posts/${publishedSlug} in dist/rss.xml`
    );

    // 3. Verify no fixture detail route, HTML output, RSS, or sitemap contains private fixtures
    const distFiles = walkFiles(distDir);
    for (const fixture of ALL_FIXTURES) {
      for (const filePath of distFiles) {
        const rel = path.relative(distDir, filePath).replaceAll("\\", "/");
        assert.equal(
          rel.includes(fixture.slug),
          false,
          `Unexpected route/file generated for fixture ${fixture.relPath}: dist/${rel}`
        );
      }
    }

    const textOutputFiles = distFiles.filter(
      f => f.endsWith(".html") || f.endsWith(".xml")
    );
    assert.ok(
      textOutputFiles.length > 0,
      "Expected built HTML/XML files in dist/"
    );
    for (const filePath of textOutputFiles) {
      const rel = path.relative(distDir, filePath).replaceAll("\\", "/");
      const content = fs.readFileSync(filePath, "utf8");
      for (const fixture of ALL_FIXTURES) {
        assert.equal(
          content.includes(fixture.token),
          false,
          `Leaked fixture token ${fixture.token} in dist/${rel}`
        );
        assert.equal(
          content.includes(fixture.title),
          false,
          `Leaked fixture title ${fixture.title} in dist/${rel}`
        );
        if ("tag" in fixture && fixture.tag) {
          assert.equal(
            content.includes(fixture.tag),
            false,
            `Leaked fixture tag ${fixture.tag} in dist/${rel}`
          );
        }
      }
    }

    // 4. Verify Pagefind search fragments and indexes
    const fragmentDir = path.join(distDir, "pagefind/fragment");
    const fragmentFiles = walkFiles(fragmentDir).filter(f =>
      f.endsWith(".pf_fragment")
    );
    assert.ok(
      fragmentFiles.length > 0,
      "Expected Pagefind .pf_fragment files in dist/pagefind/fragment/"
    );

    let foundPublishedPostInSearch = false;
    for (const fragmentFile of fragmentFiles) {
      const decoded = zlib
        .gunzipSync(fs.readFileSync(fragmentFile))
        .toString("utf8");
      const fragment = JSON.parse(decoded.replace(/^pagefind_dcd/, ""));
      if (
        fragment.url === `/posts/${publishedSlug}/` &&
        fragment.meta?.title === publishedTitle
      ) {
        foundPublishedPostInSearch = true;
      }

      const serialized = JSON.stringify(fragment).toLowerCase();
      for (const fixture of ALL_FIXTURES) {
        assert.equal(
          serialized.includes(fixture.token.toLowerCase()),
          false,
          `Leaked fixture token ${fixture.token} in Pagefind fragment ${path.basename(fragmentFile)}`
        );
        assert.equal(
          serialized.includes(fixture.title.toLowerCase()),
          false,
          `Leaked fixture title ${fixture.title} in Pagefind fragment ${path.basename(fragmentFile)}`
        );
        assert.equal(
          serialized.includes(fixture.slug.toLowerCase()),
          false,
          `Leaked fixture slug ${fixture.slug} in Pagefind fragment ${path.basename(fragmentFile)}`
        );
      }
    }
    assert.equal(
      foundPublishedPostInSearch,
      true,
      `Expected normal post '${publishedTitle}' (/posts/${publishedSlug}/) in Pagefind search fragments`
    );

    const indexDir = path.join(distDir, "pagefind/index");
    const indexFiles = walkFiles(indexDir).filter(f => f.endsWith(".pf_index"));
    assert.ok(
      indexFiles.length > 0,
      "Expected Pagefind .pf_index files in dist/pagefind/index/"
    );
    for (const indexFile of indexFiles) {
      const decoded = zlib
        .gunzipSync(fs.readFileSync(indexFile))
        .toString("utf8")
        .toLowerCase();
      for (const fixture of ALL_FIXTURES) {
        assert.equal(
          decoded.includes(fixture.token.toLowerCase()),
          false,
          `Leaked fixture token ${fixture.token} in Pagefind index ${path.basename(indexFile)}`
        );
      }
    }

    passed = true;
  } finally {
    for (const filePath of createdFiles) {
      fs.rmSync(filePath, { force: true });
    }
    for (let i = createdDirs.length - 1; i >= 0; i--) {
      const dirPath = createdDirs[i];
      if (fs.existsSync(dirPath) && fs.readdirSync(dirPath).length === 0) {
        fs.rmdirSync(dirPath);
      }
    }
    if (!passed) {
      fs.rmSync(publicPagefindDir, { recursive: true, force: true });
    }
  }
});
