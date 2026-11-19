import { defineSiteConfig } from "./src/types/config";

export default defineSiteConfig({
  site: {
    url: "https://example.com/",
    title: "我的博客",
    description: "一个简洁、响应式、注重阅读体验与 SEO 的个人中文博客。",
    author: "作者名",
    profile: "https://example.com/about",
    ogImage: "default-og.png",
    lang: "zh-CN",
    timezone: "Asia/Shanghai",
    dir: "ltr",
  },
  posts: {
    perPage: 6,
    perIndex: 4,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: false,
    showArchives: true,
    showBackButton: true,
    editPost: {
      enabled: false,
    },
    search: "pagefind",
    toc: true,
  },
  socials: [
    { name: "github", url: "https://github.com/your-username" },
    { name: "mail", url: "mailto:author@example.com" },
  ],
  shareLinks: [
    { name: "x", url: "https://x.com/intent/post?url=" },
    { name: "telegram", url: "https://t.me/share/url?url=" },
    { name: "mail", url: "mailto:?subject=分享这篇文章&body=" },
  ],
});
