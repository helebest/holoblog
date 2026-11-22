/**
 * Internal resolved configuration used throughout the codebase.
 *
 * Prefer editing `site.config.ts` instead of this file. This module exists to
 * apply defaults and expose a fully-resolved config shape (`ResolvedBlogConfig`).
 */
import userConfig from "@/site.config";
import type { ResolvedBlogConfig } from "./types/config";
import {
  PUBLIC_AI_SEARCH_ENDPOINT,
  PUBLIC_GOOGLE_SITE_VERIFICATION,
  PUBLIC_TURNSTILE_SITE_KEY,
} from "astro:env/client";

const DEFAULT_OG_IMAGE = "default-og.png";
const DEFAULT_AI_SEARCH_TIMEOUT_MS = 10000;

const config: ResolvedBlogConfig = {
  site: {
    ...userConfig.site,
    ogImage: userConfig.site.ogImage ?? DEFAULT_OG_IMAGE,
    lang: userConfig.site.lang ?? "zh-CN",
    timezone: userConfig.site.timezone ?? "Asia/Shanghai",
    dir: userConfig.site.dir ?? "ltr",
    googleVerification:
      userConfig.site.googleVerification || PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  posts: {
    perPage: userConfig.posts?.perPage ?? 6,
    perIndex: userConfig.posts?.perIndex ?? 4,
    scheduledPostMargin: 15 * 60 * 1000,
  },
  features: {
    lightAndDarkMode: userConfig.features?.lightAndDarkMode ?? true,
    dynamicOgImage: userConfig.features?.dynamicOgImage ?? false,
    showArchives: userConfig.features?.showArchives ?? true,
    showBackButton: userConfig.features?.showBackButton ?? true,
    editPost: userConfig.features?.editPost ?? { enabled: false },
    search: userConfig.features?.search ?? "pagefind",
    aiSearch: {
      enabled: userConfig.features?.aiSearch?.enabled ?? true,
      endpoint:
        userConfig.features?.aiSearch?.endpoint ||
        PUBLIC_AI_SEARCH_ENDPOINT ||
        "",
      timeoutMs:
        userConfig.features?.aiSearch?.timeoutMs ??
        DEFAULT_AI_SEARCH_TIMEOUT_MS,
      turnstileSiteKey:
        userConfig.features?.aiSearch?.turnstileSiteKey ||
        PUBLIC_TURNSTILE_SITE_KEY ||
        "",
    },
    toc: userConfig.features?.toc ?? true,
  },
  socials: userConfig.socials ?? [],
  shareLinks: userConfig.shareLinks ?? [],
};

export default config;
