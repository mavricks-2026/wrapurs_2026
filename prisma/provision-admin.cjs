// Run only by an authorized database operator, with an explicit environment.
const { randomBytes, scryptSync } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    email.endsWith("@example.com") || password.length < 16 || password.length > 1024) {
  console.error("Set ADMIN_EMAIL and a new ADMIN_PASSWORD of at least 16 characters (not a demo address).");
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
const passwordHash = salt + ":" + scryptSync(password, salt, 64).toString("hex");
const prisma = new PrismaClient();
(async () => {
  // Explicit operator action; overwrite the password if the account already exists.
  await prisma.user.upsert({
    where: { email },
    create: { email, name: "WrapUrs Admin", passwordHash, role: "ADMIN" },
    update: { passwordHash, role: "ADMIN" },
  });
  console.log("Administrator provisioned. Remove ADMIN_PASSWORD from the shell environment.");
})().catch(e => { console.error("Admin provisioning failed:", e.code || "database error"); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
