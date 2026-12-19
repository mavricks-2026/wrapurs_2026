// Shared Prisma 7 constructor for operator/QA scripts (Node, not bundled UI).
require("dotenv").config({ quiet: true });
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");

function createClient(connectionString = process.env.DATABASE_URL) {
  if (!connectionString?.trim()) throw new Error("DATABASE_URL must be configured.");
  return new PrismaClient({ adapter: new PrismaPg({
    connectionString, connectionTimeoutMillis: 5000, max: 10,
  }) });
}
module.exports = { createClient };
