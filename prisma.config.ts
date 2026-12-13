import "dotenv/config";
import { defineConfig } from "prisma/config";

// DATABASE_URL is only needed by commands that talk to the database (migrate, seed, studio).
// `prisma generate` runs during install on build servers where it may not be set.
// Migrations need a direct (non-pooled) connection; on Supabase that is the session pooler (port 5432), see docs/DEPLOYMENT.md.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(url ? { datasource: { url } } : {}),
});
