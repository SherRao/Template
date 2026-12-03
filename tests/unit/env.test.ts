import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

describe("parseEnv", () => {
    it("needs no variables", () => {
        expect(parseEnv({})).toEqual({});
    });

    it("treats an empty value as unset", () => {
        expect(parseEnv({ DATABASE_URL: "", SITE_URL: "" })).toEqual({});
    });

    it("accepts a Postgres URL and an http(s) site URL", () => {
        const env = parseEnv({
            DATABASE_URL: "postgresql://user:password@ep-example.neon.tech/app?sslmode=require",
            SITE_URL: "https://example.com",
        });
        expect(env.DATABASE_URL).toBe("postgresql://user:password@ep-example.neon.tech/app?sslmode=require");
        expect(env.SITE_URL).toBe("https://example.com");
    });

    it("ignores variables it doesn't know", () => {
        expect(parseEnv({ PATH: "/usr/bin" })).toEqual({});
    });

    it("names every bad variable in one error", () => {
        expect(() => parseEnv({ DATABASE_URL: "mysql://localhost/app", SITE_URL: "not a url" })).toThrow(
            /Invalid environment variables[\s\S]*DATABASE_URL: must be a postgres:\/\/ URL[\s\S]*SITE_URL/,
        );
    });
});
