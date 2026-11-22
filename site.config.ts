import { defineSiteConfig } from "./src/types/config";

export default defineSiteConfig({
  site: {
    url: "https://blog.i-am-holo.top/",
    title: "Holo's Blog",
    description: "一个简洁、响应式、注重阅读体验与 SEO 的个人中文博客。",
    author: "Holo",
    profile: "https://blog.i-am-holo.top/about",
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
    dynamicOgImage: true,
    showArchives: true,
    showBackButton: true,
    editPost: {
      enabled: false,
    },
    search: "pagefind",
    aiSearch: {
      // 占位配置：待 Cloudflare Pages 填入 PUBLIC_AI_SEARCH_ENDPOINT 与
      // PUBLIC_TURNSTILE_SITE_KEY 后自动启用 +AI 双路搜索；任一缺失时不启用。
      enabled: true,
      endpoint: "",
      turnstileSiteKey: "",
    },
    toc: true,
  },
  socials: [
    { name: "x", url: "https://x.com/helebest", linkTitle: "Holo 的 X" },
    {
      name: "mail",
      url: "mailto:helebest@gmail.com",
      linkTitle: "向 Holo 发送邮件",
    },
    {
      name: "github",
      url: "https://github.com/helebest",
      linkTitle: "Holo 的 GitHub",
    },
  ],
  shareLinks: [
    { name: "x", url: "https://x.com/intent/post?url=" },
    { name: "telegram", url: "https://t.me/share/url?url=" },
    { name: "mail", url: "mailto:?subject=分享这篇文章&body=" },
  ],
});
