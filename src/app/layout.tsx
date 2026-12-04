import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

/** Site-wide metadata. Pages set `title`, which the template turns into `<title> · <site name>`. */
export const metadata: Metadata = {
    metadataBase: siteUrl,
    title: { default: site.name, template: `%s · ${site.name}` },
    description: site.description,
    openGraph: { siteName: site.name, type: "website" },
};

/** The browser UI colour, matching the light and dark themes in globals.css. */
export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#ffffff" },
        { media: "(prefers-color-scheme: dark)", color: "#111111" },
    ],
};

/** Wraps every page, and mounts Vercel Analytics and Speed Insights. */
const RootLayout = ({ children }: Readonly<{ children: React.ReactNode }>) => (
    <html lang="en">
        <body>
            {children}
            <SpeedInsights />
            <Analytics />
        </body>
    </html>
);

export default RootLayout;
