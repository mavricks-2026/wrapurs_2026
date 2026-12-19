import "dotenv/config";
import { defineConfig } from "prisma/config";

// CLI uses the direct URL (database migrations); the app uses the pooled
// DATABASE_URL. Client generation doesn't require a database connection.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
