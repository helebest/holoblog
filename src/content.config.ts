import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";
import { POST_SOURCE_TYPES, validatePostSource } from "./utils/postSource";

export const BLOG_PATH = "src/data/blog";

// 排除任意层级中以下划线 `_` 开头的文件与目录
export const CONTENT_GLOB_PATTERN = ["**/*.{md,mdx}", "!**/_*", "!**/_*/**"];

const posts = defineCollection({
  loader: glob({ pattern: CONTENT_GLOB_PATTERN, base: `./${BLOG_PATH}` }),
  schema: ({ image }) => {
    const schema = z.object({
      author: z.string().optional(),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string().min(1),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string().min(1)).min(1),
      cover: image().or(z.string()).optional(),
      ogImage: image().or(z.string()).optional(),
      description: z.string().min(1),
      sourceType: z.enum(POST_SOURCE_TYPES).default("original"),
      translationOf: z.string().optional(),
      canonicalURL: z.string().optional(),
      hideEditPost: z.boolean().optional(),
      hideToc: z.boolean().optional(),
      // 空字符串视为未设置，回退到站点全局时区
      timezone: z
        .string()
        .optional()
        .transform(tz => tz || undefined),
    });

    return schema
      .superRefine((data, ctx) => {
        for (const issue of validatePostSource(data, config.site.url)) {
          ctx.addIssue({
            code: "custom",
            path: issue.path,
            message: issue.message,
          });
        }
      })
      .transform(data => ({
        ...data,
        author: data.author?.trim() || config.site.author,
        canonicalURL: data.canonicalURL?.trim(),
        translationOf: data.translationOf?.trim(),
      }));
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
