export const POST_SOURCE_TYPES = [
  "original",
  "translation",
  "reprint",
] as const;

export type PostSourceType = (typeof POST_SOURCE_TYPES)[number];

export const POST_SOURCE_META_NAME = "holoblog:source-type";

export type PostSourceField =
  "sourceType" | "canonicalURL" | "translationOf" | "tags" | "author";

export type PostSourceIssue = {
  path: [PostSourceField];
  message: string;
};

export type PostSourceInput = {
  sourceType?: PostSourceType;
  canonicalURL?: string;
  translationOf?: string;
  tags: readonly string[];
  author?: string;
};

export function isPostSourceType(value: string): value is PostSourceType {
  return (POST_SOURCE_TYPES as readonly string[]).includes(value);
}

/**
 * Checks whether `value` is a complete external HTTP(S) URL suitable for
 * pointing to an original source outside `site`, with no credentials and no
 * `#` fragment. Domain-agnostic by design (works for any external site).
 */
export function isExternalSourceUrl(
  value: string | undefined,
  site: string
): boolean {
  const href = value?.trim() ?? "";
  const url = URL.parse(href);
  return Boolean(
    url &&
    /^https?:\/\//i.test(href) &&
    url.hostname.replace(/\.$/, "") !==
      new URL(site).hostname.replace(/\.$/, "") &&
    !url.username &&
    !url.password &&
    !url.href.includes("#")
  );
}

/**
 * Validates frontmatter source classification (`sourceType`) and its invariants
 * with `canonicalURL`, `translationOf`, `tags`, and `author`.
 */
export function validatePostSource(
  input: PostSourceInput,
  site: string
): PostSourceIssue[] {
  const issues: PostSourceIssue[] = [];
  const sourceType: PostSourceType = input.sourceType ?? "original";
  const normalizedTags = input.tags.map(tag => tag.trim());
  const hasRepostTag = normalizedTags.includes("转载");
  const hasTranslationTag = normalizedTags.includes("译文");
  const hasCanonical = input.canonicalURL !== undefined;
  const hasTranslationOf = input.translationOf !== undefined;
  const hasExplicitAuthor = Boolean(input.author?.trim());

  if (sourceType === "original") {
    if (hasCanonical) {
      issues.push({
        path: ["canonicalURL"],
        message:
          'Original posts (default sourceType "original") cannot set "canonicalURL". For a Chinese translation, set sourceType: "translation" and move the external source URL to "translationOf"; for a verbatim same-language reprint, set sourceType: "reprint".',
      });
    }
    if (hasTranslationOf) {
      issues.push({
        path: ["translationOf"],
        message:
          'Posts with "translationOf" must explicitly set sourceType: "translation".',
      });
    }
    if (hasRepostTag) {
      issues.push({
        path: ["sourceType"],
        message:
          'Tag "转载" is only allowed when sourceType is "reprint". For a verbatim reprint, set sourceType: "reprint" with an external "canonicalURL"; for a translation, set sourceType: "translation", put the source URL in "translationOf", and replace tag "转载" with "译文".',
      });
    }
    if (hasTranslationTag) {
      issues.push({
        path: ["sourceType"],
        message:
          'Tag "译文" requires sourceType: "translation" and an external source URL in "translationOf".',
      });
    }
    return issues;
  }

  if (sourceType === "translation") {
    if (hasCanonical) {
      issues.push({
        path: ["canonicalURL"],
        message:
          'Posts with sourceType "translation" must use a self-referencing canonical URL. Remove "canonicalURL" and put the external source URL in "translationOf".',
      });
    }
    if (!isExternalSourceUrl(input.translationOf, site)) {
      issues.push({
        path: ["translationOf"],
        message:
          'Posts with sourceType "translation" must set "translationOf" to a complete external HTTP(S) URL without credentials or a fragment (#).',
      });
    }
    if (hasRepostTag) {
      issues.push({
        path: ["tags"],
        message:
          'Posts with sourceType "translation" must not use tag "转载". Replace it with "译文" to keep translations distinct from verbatim reprints.',
      });
    }
    if (!hasExplicitAuthor) {
      issues.push({
        path: ["author"],
        message:
          'Posts with sourceType "translation" must explicitly set "author" to the original author instead of falling back to the site author.',
      });
    }
    return issues;
  }

  // sourceType === "reprint"
  if (!isExternalSourceUrl(input.canonicalURL, site)) {
    issues.push({
      path: ["canonicalURL"],
      message:
        'Posts with sourceType "reprint" must set "canonicalURL" to a complete external HTTP(S) URL without credentials or a fragment (#).',
    });
  }
  if (hasTranslationOf) {
    issues.push({
      path: ["translationOf"],
      message:
        'Posts with sourceType "reprint" cannot set "translationOf". If this post is a translation, change sourceType to "translation" and remove "canonicalURL".',
    });
  }
  if (hasTranslationTag) {
    issues.push({
      path: ["tags"],
      message:
        'Posts with sourceType "reprint" must not use tag "译文". If this post is a translation, change sourceType to "translation".',
    });
  }
  if (!hasExplicitAuthor) {
    issues.push({
      path: ["author"],
      message:
        'Posts with sourceType "reprint" must explicitly set "author" to the original author instead of falling back to the site author.',
    });
  }
  return issues;
}
