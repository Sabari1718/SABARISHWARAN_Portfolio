import { defineConfig, env } from "prisma/config";

// The Prisma CLI does not read env files by itself: load the same files Next.js uses (first one wins per key).
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file not present
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DATABASE_URL") },
});
