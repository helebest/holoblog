import {
  defineConfig,
  envField,
  fontProviders,
  sharpImageService,
  svgoOptimizer,
} from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import rehypeCallouts from "rehype-callouts";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import { canonicalSitemap } from "./src/utils/canonicalSitemap";
import {
  POST_IMAGE_QUALITY,
  POST_IMAGE_WIDTHS,
  rehypeLeadImage,
} from "./src/utils/rehypeLeadImage";
import { rehypeTableWrapper } from "./src/utils/rehypeTableWrapper";
import { rehypeStraightQuotesInBlockquote } from "./src/utils/rehypeStraightQuotesInBlockquote";
import { remarkPromptCaption } from "./src/utils/remarkPromptCaption";
import {
  inlineTocDeprecation,
  rehypeInlineToc,
} from "./src/utils/rehypeInlineToc";
import config from "./site.config";

export default defineConfig({
  site: config.site.url,
  integrations: [
    mdx(),
    canonicalSitemap({
      filter: page =>
        config.features?.showArchives !== false || !/\/archives\/?$/.test(page),
    }),
    inlineTocDeprecation(),
  ],
  i18n: {
    locales: ["zh-CN"],
    defaultLocale: "zh-CN",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  image: {
    layout: "constrained",
    responsiveStyles: true,
    breakpoints: POST_IMAGE_WIDTHS,
    service: sharpImageService({
      webp: {
        quality: POST_IMAGE_QUALITY,
      },
    }),
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkPromptCaption],
      rehypePlugins: [
        rehypeHeadingIds,
        rehypeInlineToc,
        rehypeCallouts,
        rehypeTableWrapper,
        rehypeLeadImage,
        rehypeStraightQuotesInBlockquote,
      ],
    }),
    shikiConfig: {
      themes: {
        light: "github-light-high-contrast",
        dark: "github-dark-default",
      },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  fonts: [
    {
      name: "Google Sans Code",
      cssVariable: "--font-google-sans-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [400, 500, 600, 700],
      styles: ["normal"],
      // Browsers only: OG images use their own CJK font (src/utils/ogImage.ts).
      formats: ["woff2"],
    },
    {
      name: "Noto Sans SC",
      cssVariable: "--font-noto-sans-sc",
      provider: fontProviders.google(),
      subsets: ["chinese-simplified"],
      weights: ["100 900"],
      styles: ["normal"],
      fallbacks: [],
      formats: ["woff2"],
    },
  ],
  env: {
    schema: {
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
      PUBLIC_AI_SEARCH_ENDPOINT: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
    },
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
});
