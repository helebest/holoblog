import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { getPostSlug } from "@/utils/getPostPaths";
import { postFilter } from "@/utils/postFilter";
import { renderOgImage } from "@/utils/ogImage";
import { resolveTimezone } from "@/utils/resolveTimezone";
import config from "@/config";

dayjs.extend(utc);
dayjs.extend(timezone);

export async function getStaticPaths() {
  if (!config.features.dynamicOgImage) {
    return [];
  }

  const posts = await getCollection("posts").then(p =>
    p.filter(post => postFilter(post) && !post.data.ogImage && !post.data.cover)
  );

  return posts.map(post => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: post,
  }));
}

export const GET: APIRoute = async ({ props }) => {
  if (!config.features.dynamicOgImage) {
    return new Response(null, { status: 404, statusText: "Not found" });
  }

  const {
    title,
    description,
    pubDatetime,
    modDatetime,
    timezone: tz,
  } = props.data;

  const date = dayjs(
    modDatetime && modDatetime > pubDatetime ? modDatetime : pubDatetime
  )
    .tz(resolveTimezone(tz ?? config.site.timezone))
    .format(
      config.site.lang.toLowerCase().startsWith("zh")
        ? "YYYY年M月D日"
        : "D MMM, YYYY"
    );

  return renderOgImage({ title, description, meta: date });
};
