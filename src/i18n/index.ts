import type { UIStrings } from "./types";

export { tplStr } from "./format";

const modules = import.meta.glob<{ default: UIStrings }>("./lang/*.ts", {
  eager: true,
});

const translations: Record<string, UIStrings> = {};
for (const [path, mod] of Object.entries(modules)) {
  const locale = path.slice("./lang/".length, -".ts".length);
  translations[locale] = mod.default;
}

type ResolvedStrings = { [K in keyof UIStrings]: Required<UIStrings[K]> };

/**
 * 返回指定语言环境的界面文案，找不到时默认回退到简体中文（zh-CN）。
 */
export function useTranslations(locale: string = "zh-CN"): ResolvedStrings {
  const t = translations[locale] ?? translations["zh-CN"] ?? translations["en"];
  return {
    ...t,
    post: { tableOfContents: "目录", ...t.post },
    a11y: {
      skipTableOfContents: "跳过目录",
      sectionLink: "本节链接：{{heading}}",
      darkTheme: "Dark theme",
      switchToLightTheme: "Switch to light theme",
      switchToDarkTheme: "Switch to dark theme",
      ...t.a11y,
    },
  };
}
