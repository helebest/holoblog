import type { UIStrings } from "../types";

export default {
  nav: {
    // Header & breadcrumb navigation stays in English by design.
    home: "Home",
    posts: "Posts",
    tags: "Tags",
    about: "About",
    archives: "Archives",
    search: "Search",
  },
  post: {
    publishedAt: "发布于",
    updatedAt: "更新于",
    sharePostIntro: "分享这篇文章：",
    sharePostOn: "分享到 {{platform}}",
    sharePostViaEmail: "通过邮件分享这篇文章",
    tagLabel: "标签",
    backToTop: "返回顶部",
    tableOfContents: "目录",
    goBack: "返回",
    editPage: "编辑此页",
    previousPost: "上一篇",
    nextPost: "下一篇",
  },
  pagination: {
    prev: "上一页",
    next: "下一页",
    page: "页",
  },
  home: {
    socialLinks: "社交链接",
    featured: "精选文章",
    recentPosts: "最新文章",
    allPosts: "全部文章",
  },
  footer: {
    copyright: "版权所有",
    allRightsReserved: "All rights reserved",
  },
  pages: {
    tagTitle: "Tag",
    tagDesc: "包含该标签的所有文章",

    tagsTitle: "Tags",
    tagsDesc: "文章中使用的全部标签。",

    postsTitle: "Posts",
    postsDesc: "已发布的全部文章。",

    archivesTitle: "Archives",
    archivesDesc: "按时间归档的全部文章。",

    searchTitle: "Search",
    searchDesc: "搜索站内文章……",
  },
  a11y: {
    sectionLink: "本节链接：{{heading}}",
    skipToContent: "跳转到正文",
    skipTableOfContents: "跳过目录",
    openMenu: "打开菜单",
    closeMenu: "关闭菜单",
    toggleTheme: "Toggle theme",
    darkTheme: "Dark theme",
    switchToLightTheme: "Switch to light theme",
    switchToDarkTheme: "Switch to dark theme",
    searchPlaceholder: "搜索文章……",
    noResults: "未找到相关结果",
    goToPreviousPage: "前往上一页",
    goToNextPage: "前往下一页",
  },
  notFound: {
    title: "404 Not Found",
    message: "抱歉，你访问的页面不存在。",
    goHome: "返回首页",
  },
  search: {
    label: "搜索本站",
    clear: "清除",
    loadMore: "加载更多结果",
    searching: "正在搜索「{{query}}」……",
    zeroResults: "未找到与「{{query}}」相关的结果",
    resultCount: "找到 {{count}} 条与「{{query}}」相关的结果",
    aiToggleLabel: "开启 AI 双路召回",
    aiToggleTitle: "开启后同时使用全文检索与 AI 语义召回",
    aiRecalling: "AI 语义召回中……",
    aiSummaryTitle: "AI 摘要",
    sourceBoth: "全文 + AI",
    sourceAi: "AI 召回",
    devHintTitle: "开发模式提示：",
    devHintBody:
      "请先执行一次构建以生成搜索索引，之后即可在开发环境下查看搜索结果。",
  },
} satisfies UIStrings;
