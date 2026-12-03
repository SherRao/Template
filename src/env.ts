import { z } from "zod";

// An empty value counts as unset: Vercel and .env files often leave a variable declared but blank.
const optional = <T extends z.ZodType>(schema: T) =>
    z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

/** The server's environment variables. Every one is documented in .env.example. */
const schema = z.object({
    // Neon Postgres. Unset, the app runs on an in-memory database (see src/db/client.ts).
    DATABASE_URL: optional(z.url({ protocol: /^postgres(ql)?$/, error: "must be a postgres:// URL" })),
    // The site's public address, for metadata, robots.txt and the sitemap.
    SITE_URL: optional(z.url({ protocol: /^https?$/, error: "must be an http(s):// URL" })),
    // Set by Vercel: the production domain, without a protocol.
    VERCEL_PROJECT_PRODUCTION_URL: optional(z.string()),
});

export type Env = z.infer<typeof schema>;

/** Reads and checks the environment, or throws one error naming every bad variable. */
export const parseEnv = (source: Record<string, string | undefined>): Env => {
    const result = schema.safeParse(source);
    if (result.success) return result.data;
    const problems = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid environment variables (see .env.example):\n${problems.join("\n")}`);
};

export const env = parseEnv(process.env);
