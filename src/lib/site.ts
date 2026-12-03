import { env } from "@/env";
import packageJson from "../../package.json";

/** The site's name and one-line description, used in the page title, metadata and home page. */
export const site = {
    name: "template",
    description: "A blank full-stack starting point.",
};

/** The app's version, from package.json (release-please bumps it). */
export const version = packageJson.version;

/** The site's public address: SITE_URL, else the Vercel production domain, else localhost. */
export const siteUrl = new URL(
    env.SITE_URL ??
        (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
);
