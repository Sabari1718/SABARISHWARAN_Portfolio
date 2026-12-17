// Creates the admin account for /admin (there is no public sign-up), or resets its password.
//
//   npm run admin:create -- --email you@example.com --name "Your Name"
//   npm run admin:create -- --email you@example.com --reset          (new password, signs out every session)
//
// The password is typed twice without being shown. For automated setups set ADMIN_PASSWORD in the environment
// instead (it is never written anywhere). DATABASE_URL comes from the environment, or from .env.local / .env.
// Passwords are hashed with scrypt in the same format as src/lib/server/password.ts — keep the two in step.
import { randomBytes, scrypt } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
}
const flag = (name) => process.argv.includes(`--${name}`);

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const file of [".env.local", ".env"]) {
    const p = path.join(root, file);
    if (!existsSync(p)) continue;
    const m = /^\s*DATABASE_URL\s*=\s*"?([^"\r\n]+)"?\s*$/m.exec(readFileSync(p, "utf8"));
    if (m) return m[1];
  }
  return null;
}

function passwordProblem(password) {
  if (password.length < 8) return "Use at least 8 characters.";
  if (password.length > 200) return "Use at most 200 characters.";
  return null;
}

function hashPassword(password) {
  const N = 32768, r = 8, p = 1;
  const salt = randomBytes(16);
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 64, { N, r, p, maxmem: 96 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(`scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`),
    ),
  );
}

/** Reads a line without echoing it. */
function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.stdoutMuted = true;
    rl._writeToOutput = (s) => {
      if (!rl.stdoutMuted || s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const cuid = () => "c" + Array.from(randomBytes(24), (b) => (b % 36).toString(36)).join("");

async function main() {
  const email = (arg("email") ?? "").trim().toLowerCase();
  const name = (arg("name") ?? "").trim();
  const reset = flag("reset");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Give the admin email: --email you@example.com');
  if (!reset && !name) throw new Error('Give the admin name: --name "Your Name"');

  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set (environment, .env.local or .env).");

  let password = process.env.ADMIN_PASSWORD ?? "";
  if (!password) {
    if (!process.stdin.isTTY) throw new Error("No terminal to type the password in: set ADMIN_PASSWORD instead.");
    password = await askHidden("New admin password: ");
    const again = await askHidden("Type it again: ");
    if (password !== again) throw new Error("The two passwords do not match.");
  }
  const problem = passwordProblem(password);
  if (problem) throw new Error(`Password not accepted: ${problem}`);

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const existing = await client.query('SELECT id FROM "AdminUser" WHERE email = $1', [email]);
    const hash = await hashPassword(password);
    if (reset) {
      if (!existing.rowCount) throw new Error(`No admin with the email ${email}.`);
      const id = existing.rows[0].id;
      await client.query('UPDATE "AdminUser" SET "passwordHash" = $1, "passwordChangedAt" = now(), "updatedAt" = now() WHERE id = $2', [hash, id]);
      const { rowCount } = await client.query('DELETE FROM "AdminSession" WHERE "userId" = $1', [id]);
      await client.query('INSERT INTO "AdminActivityLog" (id, "userId", action, entity, "entityId", summary) VALUES ($1, $2, $3, $4, $5, $6)', [
        cuid(), id, "security", "account", id, "Password reset from the command line",
      ]);
      console.log(`Password reset for ${email}. ${rowCount} session(s) signed out.`);
      return;
    }
    if (existing.rowCount) throw new Error(`An admin with the email ${email} already exists. Use --reset to set a new password.`);
    const id = cuid();
    await client.query('INSERT INTO "AdminUser" (id, email, name, "passwordHash", "updatedAt") VALUES ($1, $2, $3, $4, now())', [id, email, name, hash]);
    await client.query('INSERT INTO "AdminActivityLog" (id, "userId", action, entity, "entityId", summary) VALUES ($1, $2, $3, $4, $5, $6)', [
      cuid(), id, "security", "account", id, "Admin account created from the command line",
    ]);
    console.log(`Admin account created for ${email}. Sign in at /admin.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
