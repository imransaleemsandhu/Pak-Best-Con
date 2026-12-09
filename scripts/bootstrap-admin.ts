/**
 * One-time administrator bootstrap.
 *
 *   npm run admin:bootstrap                 → prompts for the password (input hidden)
 *   ADMIN_BOOTSTRAP_PASSWORD=… npm run admin:bootstrap
 *
 * Only e-mails in ADMIN_ALLOWED_EMAILS (default: syedbasitabbas7@gmail.com) are accepted.
 * The password is never printed or stored anywhere except as an argon2id hash.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { bootstrapAdmin } from "./lib/admin";

async function promptHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error("No TTY available: set ADMIN_BOOTSTRAP_PASSWORD instead.");
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (char: string) => {
      if (char === "\r" || char === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (char === "\u0003") {
        reject(new Error("Cancelled"));
      } else if (char === "\u007f" || char === "\b") {
        value = value.slice(0, -1);
      } else {
        value += char;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const email = (process.argv[2] ?? process.env.ADMIN_ALLOWED_EMAILS?.split(",")[0] ?? "").trim();
  if (!email) throw new Error("No administrator e-mail configured (ADMIN_ALLOWED_EMAILS).");
  let password = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
  if (!password) {
    password = await promptHidden(`Password for ${email}: `);
    const confirm = await promptHidden("Confirm password: ");
    if (password !== confirm) throw new Error("Passwords do not match.");
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const result = await bootstrapAdmin(db, email, password);
    console.log(`Administrator ${email} ${result}. Existing sessions for this account were revoked.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
