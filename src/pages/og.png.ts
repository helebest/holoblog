import type { APIRoute } from "astro";
import { renderOgImage } from "@/utils/ogImage";
import config from "@/config";

export const GET: APIRoute = async () =>
  renderOgImage({
    title: config.site.title,
    description: config.site.description,
    meta: config.site.author,
  });
