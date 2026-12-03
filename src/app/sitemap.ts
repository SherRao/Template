import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Every public page. Add new pages here. */
const sitemap = (): MetadataRoute.Sitemap => [{ url: new URL("/", siteUrl).href }];

export default sitemap;
