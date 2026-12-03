import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const robots = (): MetadataRoute.Robots => ({
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
});

export default robots;
