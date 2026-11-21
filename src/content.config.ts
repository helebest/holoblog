import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";
import { isOriginalCanonical } from "./utils/repostCanonical";

export const BLOG_PATH = "src/data/blog";

// 排除任意层级中以下划线 `_` 开头的文件与目录
export const CONTENT_GLOB_PATTERN = ["**/*.{md,mdx}", "!**/_*", "!**/_*/**"];

const posts = defineCollection({
  loader: glob({ pattern: CONTENT_GLOB_PATTERN, base: `./${BLOG_PATH}` }),
  schema: ({ image }) => {
    const schema = z.object({
      author: z.string().default(config.site.author),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string().min(1),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string().min(1)).min(1),
      cover: image().or(z.string()).optional(),
      ogImage: image().or(z.string()).optional(),
      description: z.string().min(1),
      canonicalURL: z.string().optional(),
      hideEditPost: z.boolean().optional(),
      hideToc: z.boolean().optional(),
      // 空字符串视为未设置，回退到站点全局时区
      timezone: z
        .string()
        .optional()
        .transform(tz => tz || undefined),
    });

    return schema.refine(
      ({ tags, canonicalURL }) =>
        !tags.some(tag => tag.trim() === "转载") ||
        isOriginalCanonical(canonicalURL, config.site.url),
      {
        path: ["canonicalURL"],
        message:
          "标记为「转载」的文章必须填写站外原文的完整 HTTP(S) URL，且网址不能含有片段（#）。",
      }
    );
  },
});

const pages = defineCollection({
  loader: glob({ pattern: CONTENT_GLOB_PATTERN, base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    ogImage: z.string().optional(),
    canonicalURL: z.string().optional(),
  }),
});

export const collections = { posts, pages };
