import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parse } from "parse5";

const DEFAULT_PROJECT_ID =
  process.env.VERTEX_SEARCH_PROJECT_ID || "vertex-ai-490916";
const DEFAULT_LOCATION = process.env.VERTEX_SEARCH_LOCATION || "global";
const DEFAULT_DATA_STORE_ID =
  process.env.VERTEX_SEARCH_DATA_STORE_ID || "holoblog-posts";
const DEFAULT_SITE_URL =
  process.env.VERTEX_SEARCH_SITE_URL || "https://blog.i-am-holo.top";
const DIST_POSTS_DIR = path.resolve(process.cwd(), "dist/posts");

function log(message) {
  process.stdout.write(`${message}\n`);
}

function getAttr(node, name) {
  if (!node?.attrs) return undefined;
  return node.attrs.find(a => a.name === name)?.value;
}

function walk(node, visitor) {
  if (!node) return;
  visitor(node);
  if (Array.isArray(node.childNodes)) {
    for (const child of node.childNodes) {
      walk(child, visitor);
    }
  }
}

function extractText(node) {
  if (!node) return "";
  if (node.nodeName === "#text") return node.value ?? "";
  if (
    node.tagName === "script" ||
    node.tagName === "style" ||
    node.tagName === "svg"
  ) {
    return "";
  }
  if (getAttr(node, "data-pagefind-ignore") !== undefined) {
    return "";
  }
  if (!Array.isArray(node.childNodes)) return "";
  return node.childNodes.map(extractText).join("");
}

function serializeCleanHtml(node) {
  if (!node) return "";
  if (node.nodeName === "#text") {
    return (node.value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }
  if (!node.tagName) {
    return Array.isArray(node.childNodes)
      ? node.childNodes.map(serializeCleanHtml).join("")
      : "";
  }

  const tag = node.tagName.toLowerCase();
  if (
    tag === "script" ||
    tag === "style" ||
    tag === "svg" ||
    tag === "button" ||
    getAttr(node, "data-pagefind-ignore") !== undefined
  ) {
    return "";
  }

  const inner = Array.isArray(node.childNodes)
    ? node.childNodes.map(serializeCleanHtml).join("")
    : "";

  const semanticTags = new Set([
    "article",
    "section",
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "ul",
    "ol",
    "li",
    "blockquote",
    "pre",
    "code",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "strong",
    "em",
  ]);

  if (semanticTags.has(tag)) {
    return `<${tag}>${inner}</${tag}>`;
  }
  return inner;
}

function collectPostHtmlFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip numeric pagination directories like dist/posts/2/index.html
      if (/^\d+$/.test(entry.name)) continue;
      results.push(...collectPostHtmlFiles(fullPath));
    } else if (entry.name === "index.html") {
      // Skip top-level dist/posts/index.html listing page
      if (path.resolve(dir) !== DIST_POSTS_DIR) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

function toDocumentId(relPath) {
  const normalized = relPath
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .slice(0, 63);
  return normalized || "post";
}

function parseBuiltPost(htmlPath, siteUrl) {
  const rawHtml = fs.readFileSync(htmlPath, "utf8");
  const doc = parse(rawHtml);

  let title = "";
  let description = "";
  let articleNode = null;
  let publishedAt = "";
  const tags = [];

  walk(doc, node => {
    if (node.tagName === "h1" && !title) {
      title = extractText(node).trim();
    }
    if (node.tagName === "meta") {
      const name = getAttr(node, "name");
      const prop = getAttr(node, "property");
      const content = getAttr(node, "content")?.trim() ?? "";
      if (name === "description" && content && !description) {
        description = content;
      }
      if (prop === "article:published_time" && content && !publishedAt) {
        publishedAt = content;
      }
      if (prop === "article:tag" && content) {
        tags.push(content);
      }
    }
    if (node.tagName === "article" && getAttr(node, "id") === "article") {
      articleNode = node;
    }
  });

  if (!articleNode) return null;

  const relDir = path
    .relative(DIST_POSTS_DIR, path.dirname(htmlPath))
    .replaceAll(path.sep, "/");
  const relativeUrl = `/posts/${relDir}/`;
  const absoluteUrl = new URL(relativeUrl, siteUrl).href;

  if (!title) {
    walk(doc, node => {
      if (node.tagName === "title" && !title) {
        title = extractText(node).split("|")[0].trim();
      }
    });
  }

  const bodyHtml = serializeCleanHtml(articleNode);
  const fullHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${title
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")}</title></head><body><h1>${title
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")}</h1>${bodyHtml}</body></html>`;

  return {
    id: toDocumentId(`posts-${relDir}`),
    structData: {
      title,
      url: relativeUrl,
      link: absoluteUrl,
      description,
      ...(publishedAt ? { publishedAt } : {}),
      ...(tags.length > 0 ? { tags } : {}),
    },
    content: {
      mimeType: "text/html",
      rawBytes: Buffer.from(fullHtml, "utf8").toString("base64"),
    },
  };
}

function getAccessToken() {
  if (process.env.GOOGLE_ACCESS_TOKEN) {
    return process.env.GOOGLE_ACCESS_TOKEN.trim();
  }
  return execFileSync("gcloud", ["auth", "print-access-token"], {
    encoding: "utf8",
  }).trim();
}

async function pollOperation(operationName, token, projectId) {
  const url = `https://discoveryengine.googleapis.com/v1/${operationName}`;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Goog-User-Project": projectId,
      },
    });
    if (!res.ok) {
      throw new Error(
        `Failed to poll operation (${res.status}): ${await res.text()}`
      );
    }
    const op = await res.json();
    if (op.done) {
      if (op.error) {
        throw new Error(`Import operation failed: ${JSON.stringify(op.error)}`);
      }
      return op;
    }
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw new Error(`Timed out waiting for operation ${operationName}`);
}

async function listRemoteDocumentIds(baseBranchUrl, token, projectId) {
  const ids = [];
  let pageToken = "";
  do {
    const url = new URL(`${baseBranchUrl}/documents`);
    url.searchParams.set("pageSize", "100");
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Goog-User-Project": projectId,
      },
    });
    if (!res.ok) {
      throw new Error(
        `Failed to list remote documents (${res.status}): ${await res.text()}`
      );
    }
    const data = await res.json();
    for (const doc of data.documents ?? []) {
      if (doc.id) ids.push(doc.id);
    }
    pageToken = data.nextPageToken ?? "";
  } while (pageToken);

  return ids;
}

async function deleteRemoteDocument(baseBranchUrl, id, token, projectId) {
  const res = await fetch(
    `${baseBranchUrl}/documents/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Goog-User-Project": projectId,
      },
    }
  );
  if (!res.ok && res.status !== 404) {
    throw new Error(
      `Failed to delete stale document ${id} (${res.status}): ${await res.text()}`
    );
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const htmlFiles = collectPostHtmlFiles(DIST_POSTS_DIR);

  if (htmlFiles.length === 0) {
    throw new Error(
      "No built posts found in dist/posts/. Please run `pnpm build` first."
    );
  }

  const documents = htmlFiles
    .map(file => parseBuiltPost(file, DEFAULT_SITE_URL))
    .filter(Boolean);

  if (documents.length === 0) {
    throw new Error(
      'Found HTML files under dist/posts/, but none contained <article id="article">.'
    );
  }

  log(`Prepared ${documents.length} published posts for Vertex AI Search:`);
  for (const doc of documents) {
    const sizeKb = (
      Buffer.from(doc.content.rawBytes, "base64").byteLength / 1024
    ).toFixed(1);
    log(
      `  - [${doc.id}] ${doc.structData.title} (${doc.structData.url}, ${sizeKb} KB)`
    );
  }

  if (dryRun) {
    log("Dry run complete; skipping upload.");
    return;
  }

  const token = getAccessToken();
  const baseBranchUrl = `https://discoveryengine.googleapis.com/v1/projects/${DEFAULT_PROJECT_ID}/locations/${DEFAULT_LOCATION}/collections/default_collection/dataStores/${DEFAULT_DATA_STORE_ID}/branches/default_branch`;
  const importUrl = `${baseBranchUrl}/documents:import`;

  log(
    `Importing into projects/${DEFAULT_PROJECT_ID}/locations/${DEFAULT_LOCATION}/.../dataStores/${DEFAULT_DATA_STORE_ID}...`
  );

  // inlineSource supports up to 100 documents per request
  const batchSize = 50;
  for (let i = 0; i < documents.length; i += batchSize) {
    const batch = documents.slice(i, i + batchSize);
    const response = await fetch(importUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Goog-User-Project": DEFAULT_PROJECT_ID,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inlineSource: { documents: batch },
        reconciliationMode: "INCREMENTAL",
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Import request failed (${response.status}): ${await response.text()}`
      );
    }

    const operation = await response.json();
    log(`Import operation started: ${operation.name}`);

    const finished = await pollOperation(
      operation.name,
      token,
      DEFAULT_PROJECT_ID
    );
    log(
      `Batch import completed: ${JSON.stringify(finished.metadata ?? finished.response ?? {})}`
    );
  }

  // Prune remote documents that no longer exist in dist/posts/
  const currentIds = new Set(documents.map(d => d.id));
  const remoteIds = await listRemoteDocumentIds(
    baseBranchUrl,
    token,
    DEFAULT_PROJECT_ID
  );
  const staleIds = remoteIds.filter(id => !currentIds.has(id));
  for (const staleId of staleIds) {
    await deleteRemoteDocument(baseBranchUrl, staleId, token, DEFAULT_PROJECT_ID);
    log(`Pruned stale remote document: ${staleId}`);
  }
  if (staleIds.length === 0) {
    log("Remote index is fully in sync.");
  }
}

main().catch(error => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
