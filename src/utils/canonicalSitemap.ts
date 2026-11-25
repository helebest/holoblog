import { existsSync, readFileSync } from "node:fs";
import sitemap, { type SitemapOptions } from "@astrojs/sitemap";
import { validateSitemap } from "./validateSitemap";
import { validateSocialUrls } from "./validateSocialUrls";

export function canonicalSitemap(options: SitemapOptions) {
  let outDir: URL;
  let basePath: string;
  let siteRoot: URL | undefined;

  const integration = sitemap({
    ...options,
    filter(page) {
      if (options?.filter?.(page) === false) return false;

      const route = new URL(page).pathname.slice(basePath.length);
      const directory = route.replace(/^\/+|\/+$/g, "");
      const output = new URL(
        directory ? `./${directory}/index.html` : "./index.html",
        outDir
      );
      if (!existsSync(output)) return true;

      // Read the link emitted by Layout.astro so frontmatter overrides and the
      // sitemap use the same canonical URL.
      const [head] = readFileSync(output, "utf8").split("</head>", 1);
      const href = head.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
      if (href === undefined) return true;

      const canonical = href
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&#39;", "'")
        .replaceAll("&quot;", '"')
        .replaceAll("&amp;", "&");
      return URL.parse(canonical, page)?.href === page;
    },
  });

  const onConfigDone = integration.hooks["astro:config:done"];
  integration.hooks["astro:config:done"] = async args => {
    const { base, site } = args.config;
    siteRoot = site ? new URL(base, site) : undefined;
    basePath = siteRoot?.pathname ?? base;
    if (siteRoot && !basePath.endsWith("/")) siteRoot.pathname += "/";
    await onConfigDone?.(args);
  };

  const onBuildDone = integration.hooks["astro:build:done"];
  integration.hooks["astro:build:done"] = async args => {
    outDir = args.dir;
    await onBuildDone?.(args);
    if (siteRoot) {
      await validateSitemap(
        outDir,
        siteRoot,
        args.assets.get("/posts/[...slug]") ?? [],
        options?.filenameBase
      );
      const htmlPages = [...args.assets.values()]
        .flat()
        .filter(file => file.pathname.endsWith("/index.html"));
      validateSocialUrls(outDir, siteRoot, htmlPages);
    }
  };

  return integration;
}
