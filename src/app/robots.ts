import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** robots.txt: crawlers may index everything, and get pointed to the sitemap. */
const robots = (): MetadataRoute.Robots => ({
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
});

export default robots;
