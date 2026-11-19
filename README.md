# holoblog

一个基于 [Astro](https://astro.build/) 与 [Tailwind CSS](https://tailwindcss.com/) 构建的简洁中文静态博客。

## 特性

- 完整中文界面，默认时区为 `Asia/Shanghai`
- 浅色 / 深色主题切换与响应式布局
- 内置 Pagefind 静态全文搜索、标签分类、时间归档、文章目录（TOC）与 RSS 订阅
- 严格的文章 Frontmatter 校验（缺少必填字段时构建报错）
- 支持 Markdown / MDX 与代码语法高亮

## 目录结构

```text
.
├── public/                 # 无需打包处理的静态资源（favicon、默认 OG 图等）
├── src/
│   ├── assets/images/      # 文章内引用的优化图片资源
│   ├── components/         # 通用页面组件
│   ├── content/pages/      # 独立页面内容（如关于页 about.md）
│   ├── data/blog/          # 博客文章目录（Markdown / MDX）
│   ├── i18n/               # 界面多语言文案（默认 zh-CN）
│   ├── layouts/            # 页面布局
│   ├── pages/              # 路由页面与静态端点
│   └── styles/             # 全局样式与主题变量
├── site.config.ts          # 站点名称、作者、时区、功能开关等主配置
├── astro.config.ts         # Astro 构建与集成配置
├── CONTRIBUTING.md         # 写作与协作规范
└── LICENSE                 # MIT 开源许可证
```

## 快速开始

确保已安装 Node.js（>= 22.23.4）与 `pnpm`：

```bash
corepack enable pnpm
pnpm install
```

常用命令：

| 命令                | 说明                                               |
| ------------------- | -------------------------------------------------- |
| `pnpm dev`          | 启动本地开发服务器（默认 `http://localhost:4321`） |
| `pnpm build`        | 执行类型检查、站点构建与 Pagefind 搜索索引生成     |
| `pnpm preview`      | 本地预览构建产物                                   |
| `pnpm lint`         | 运行 ESLint 检查                                   |
| `pnpm format:check` | 检查 Prettier 代码格式                             |

## 站点配置

站点基本信息位于 [`site.config.ts`](./site.config.ts)，默认使用占位站名与作者名，首次使用请按需修改：

- `site.title`：站点名称
- `site.author`：默认作者名
- `site.url`：线上访问地址
- `site.description`：站点简介
- `site.timezone`：默认时区（已配置为 `Asia/Shanghai`）

## 写作与贡献

关于文章存放路径、图片存放位置、文件命名规则、Frontmatter 字段说明以及 PR 协作流程，请参阅 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。

## 许可证

本项目采用 [MIT License](./LICENSE)。
