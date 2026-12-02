import satori from "satori";
import sharp from "sharp";
import config from "@/config";

/**
 * Shared renderer for the generated social cards (`/og.png` and
 * `/posts/<slug>/index.png`).
 *
 * Satori does not fall back to system fonts, so CJK titles need a CJK font.
 * Instead of shipping a multi‑megabyte font, we ask Google Fonts for a subset
 * of Noto Sans SC that only contains the glyphs used on the card (`text=`).
 * The build already needs network access for the site fonts, so this adds no
 * new requirement.
 */

const WIDTH = 1200;
const HEIGHT = 630;
const PADDING_X = 80;
const CONTENT_WIDTH = WIDTH - PADDING_X * 2;

const COLORS = {
  background: "#fdfdfd",
  foreground: "#282728",
  muted: "#6b7280",
  border: "#ece9e9",
  accent: "#324fc6",
  accentForeground: "#ffffff",
};

const FONT_FAMILY = "Noto Sans SC";
const FONT_WEIGHTS = [400, 700] as const;

type FontWeight = (typeof FONT_WEIGHTS)[number];

type OgNode = {
  type: string;
  props: {
    style?: Record<string, string | number>;
    children?: OgNode | string | (OgNode | string)[];
  };
};

const h = (
  type: string,
  style: Record<string, string | number>,
  children?: OgNode | string | (OgNode | string)[]
): OgNode => ({ type, props: { style, children } });

async function fetchWithRetry(url: string, attempts = 3): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status} for ${url}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 500 * (i + 1)));
  }
  throw lastError;
}

async function loadFonts(text: string) {
  // Always include ASCII so punctuation / digits never fall back to tofu.
  const ascii = Array.from({ length: 95 }, (_, i) =>
    String.fromCharCode(32 + i)
  ).join("");
  const glyphs = Array.from(new Set(text + ascii)).join("");

  const cssUrl =
    "https://fonts.googleapis.com/css2?family=" +
    encodeURIComponent(FONT_FAMILY) +
    `:wght@${FONT_WEIGHTS.join(";")}&text=` +
    encodeURIComponent(glyphs);

  try {
    // No browser User-Agent → Google Fonts answers with TrueType, which
    // Satori can read (it cannot read woff2).
    const css = await (await fetchWithRetry(cssUrl)).text();
    const faces = [
      ...css.matchAll(
        /font-weight:\s*(\d+);[\s\S]*?src:\s*url\((.+?)\)\s*format\('(?:truetype|opentype)'\)/g
      ),
    ];

    if (faces.length === 0) {
      throw new Error("no TrueType font faces in Google Fonts response");
    }

    return await Promise.all(
      faces.map(async ([, weight, url]) => ({
        name: FONT_FAMILY,
        data: await (await fetchWithRetry(url)).arrayBuffer(),
        weight: Number(weight) as FontWeight,
        style: "normal" as const,
      }))
    );
  } catch (error) {
    throw new Error(
      `holoblog: failed to download the "${FONT_FAMILY}" subset for OG images ` +
        `(${error instanceof Error ? error.message : String(error)}). ` +
        "Check network access, or set features.dynamicOgImage to false and " +
        "provide public/default-og.png instead.",
      { cause: error }
    );
  }
}

function monogram(size: number): OgNode {
  return h(
    "div",
    {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: size,
      height: size,
      borderRadius: size * 0.22,
      background: COLORS.accent,
      color: COLORS.accentForeground,
      fontSize: size * 0.6,
      fontWeight: 700,
      lineHeight: 1,
    },
    config.site.title.trim().charAt(0).toUpperCase()
  );
}

export type OgImageOptions = {
  /** Main headline: post title, or the site title for the default card. */
  title: string;
  /** Secondary line(s) under the title. */
  description?: string;
  /** Small text at the bottom-right, e.g. the publish date. */
  meta?: string;
};

export async function renderOgImage({
  title,
  description,
  meta,
}: OgImageOptions): Promise<Response> {
  const siteTitle = config.site.title;
  const hostname = new URL(config.site.url).hostname;

  const titleSize = title.length > 28 ? 56 : 68;

  const tree = h(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      boxSizing: "border-box",
      width: WIDTH,
      height: HEIGHT,
      paddingTop: 64,
      paddingBottom: 48,
      paddingLeft: PADDING_X,
      paddingRight: PADDING_X,
      background: COLORS.background,
      color: COLORS.foreground,
      fontFamily: FONT_FAMILY,
      borderBottom: `14px solid ${COLORS.accent}`,
    },
    [
      // Header: monogram + site title
      h("div", { display: "flex", alignItems: "center" }, [
        monogram(56),
        h("div", { marginLeft: 20, fontSize: 30, fontWeight: 700 }, siteTitle),
      ]),

      // Body: title + description
      h(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          width: CONTENT_WIDTH,
        },
        [
          h(
            "div",
            {
              display: "block",
              width: CONTENT_WIDTH,
              fontSize: titleSize,
              fontWeight: 700,
              lineHeight: 1.3,
              lineClamp: 3,
            },
            title
          ),
          ...(description
            ? [
                h(
                  "div",
                  {
                    display: "block",
                    width: CONTENT_WIDTH,
                    marginTop: 24,
                    fontSize: 28,
                    lineHeight: 1.6,
                    color: COLORS.muted,
                    lineClamp: 2,
                  },
                  description
                ),
              ]
            : []),
        ]
      ),

      // Footer: domain + meta
      h(
        "div",
        {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          width: CONTENT_WIDTH,
          paddingTop: 24,
          borderTop: `2px solid ${COLORS.border}`,
          fontSize: 26,
          color: COLORS.muted,
        },
        [
          h("div", { color: COLORS.accent, fontWeight: 700 }, hostname),
          h("div", {}, meta ?? ""),
        ]
      ),
    ]
  );

  const fonts = await loadFonts(
    [siteTitle, siteTitle.charAt(0).toUpperCase(), hostname, title]
      .concat(description ?? "", meta ?? "")
      .join("")
  );

  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: WIDTH,
    height: HEIGHT,
    embedFont: true,
    fonts,
  });

  const png = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
