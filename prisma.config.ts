import "dotenv/config";
import { defineConfig } from "prisma/config";

// DATABASE_URL is only needed by commands that talk to the database (migrate, seed, studio).
// `prisma generate` runs during install on build servers where it may not be set.
// Migrations need a direct (non-pooled) connection; Neon's Vercel integration provides DATABASE_URL_UNPOOLED.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(url ? { datasource: { url } } : {}),
});
