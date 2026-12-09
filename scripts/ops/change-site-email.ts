/**
 * Move the site's e-mail identity from one address to another in the database the DATABASE_URL points at.
 *
 *   npm run ops:change-email -- <old@example.com> <new@example.com> [--contact-only]
 *
 * - The administrator account with the old e-mail is renamed (password, sessions and history are kept).
 * - The public contact address (SiteSetting "contact") is set when it shows the old e-mail or is blank;
 *   a different address chosen in the admin settings is left alone.
 * --contact-only: update only the public contact address (use before ADMIN_ALLOWED_EMAILS has been changed).
 * Idempotent: running it again changes nothing. Afterwards set ADMIN_ALLOWED_EMAILS to the new address in every
 * environment, otherwise the "admin" username resolves to the old e-mail and admin sign-in fails.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { z } from "zod";
import { PrismaClient, type Prisma } from "../../src/generated/prisma/client";

async function main() {
  const args = process.argv.slice(2);
  const contactOnly = args.includes("--contact-only");
  const [from, to] = z.tuple([z.email(), z.email()]).parse(args.filter((a) => !a.startsWith("--")).map((a) => a.trim().toLowerCase()));
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    await db.$transaction(async (tx) => {
      const [oldUser, newUser] = await Promise.all([
        tx.user.findUnique({ where: { email: from }, select: { id: true } }),
        tx.user.findUnique({ where: { email: to }, select: { id: true } }),
      ]);
      if (contactOnly) {
        console.log("user: skipped (--contact-only)");
      } else if (oldUser && newUser) {
        throw new Error(`Both ${from} and ${to} have accounts — resolve manually.`);
      } else if (oldUser) {
        await tx.user.update({ where: { id: oldUser.id }, data: { email: to } });
        console.log(`user: ${from} → ${to}`);
      } else {
        console.log(`user: no account with ${from} (${newUser ? "already moved" : "nothing to do"})`);
      }

      const row = await tx.siteSetting.findUnique({ where: { key: "contact" } });
      const contact = (row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? row.value : {}) as Record<string, unknown>;
      const current = typeof contact.email === "string" ? contact.email.trim().toLowerCase() : "";
      if (current === "" || current === from) {
        const value = { ...contact, email: to } as Prisma.InputJsonValue;
        await tx.siteSetting.upsert({ where: { key: "contact" }, update: { value }, create: { key: "contact", value } });
        console.log(`contact e-mail: ${current || "(blank)"} → ${to}`);
      } else {
        console.log(`contact e-mail: unchanged (${current})`);
      }
    }, { maxWait: 20_000, timeout: 30_000 }); // remote databases (Neon) can be slow to start a transaction
  } finally {
    await db.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
