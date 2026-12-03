import { expect, test } from "@playwright/test";
import packageJson from "../../package.json";

test("/api/health reports ok, the version, and isn't cached", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(await response.json()).toEqual({ status: "ok", version: packageJson.version });
});

test("robots.txt points at the sitemap", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toMatch(/Sitemap: .+\/sitemap\.xml/);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
});
