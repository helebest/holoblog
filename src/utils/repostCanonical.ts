export function isOriginalCanonical(value: string | undefined, site: string) {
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
