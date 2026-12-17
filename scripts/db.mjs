// Local PostgreSQL for development, using the real PostgreSQL binaries that the `embedded-postgres` dev dependency
// installs into node_modules (no system install, Docker or admin rights needed). Production uses any hosted
// PostgreSQL: set DATABASE_URL there instead.
//
//   node scripts/db.mjs setup    first run: create the cluster + database, write DATABASE_URL to .env.local, start
//   node scripts/db.mjs start    start the server (it keeps running in the background)
//   node scripts/db.mjs stop     stop it
//   node scripts/db.mjs status
//
// Data lives outside the project (it is a database, not something to sync or commit):
//   Windows: %LOCALAPPDATA%\sabari-portfolio\postgres     macOS/Linux: ~/.local/share/sabari-portfolio/postgres
// Override with LOCAL_PG_DATA, the port (default 5433) with LOCAL_PG_PORT. The server only listens on 127.0.0.1.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const exe = process.platform === "win32" ? ".exe" : "";
const platformPkg = `@embedded-postgres/${process.platform === "win32" ? "windows" : process.platform}-${process.arch}`;
const bin = path.join(root, "node_modules", platformPkg, "native", "bin");
const dataRoot =
  process.env.LOCAL_PG_DATA ??
  (process.platform === "win32"
    ? path.join(process.env.LOCALAPPDATA ?? path.join(homedir(), "AppData", "Local"), "sabari-portfolio", "postgres")
    : path.join(homedir(), ".local", "share", "sabari-portfolio", "postgres"));
const dataDir = path.join(dataRoot, "data");
const logFile = path.join(dataRoot, "postgres.log");
const port = Number(process.env.LOCAL_PG_PORT ?? 5433);
const user = "sabari";
const database = "sabari_portfolio";
const envFile = path.join(root, ".env.local");

/** quiet: capture output; detach: no stdio at all (the server started by pg_ctl would otherwise hold the pipes open). */
function run(cmd, args, { quiet = false, detach = false } = {}) {
  const stdio = detach ? "ignore" : quiet ? "pipe" : "inherit";
  const r = spawnSync(path.join(bin, cmd + exe), args, { stdio, encoding: "utf8", windowsHide: true });
  if (r.error) throw r.error;
  return r;
}

function ensureBinaries() {
  if (!existsSync(path.join(bin, "postgres" + exe))) {
    console.error(`PostgreSQL binaries not found in ${bin}.\nRun "npm install" first (embedded-postgres is a dev dependency).`);
    process.exit(1);
  }
}

function isRunning() {
  if (!existsSync(dataDir)) return false;
  return run("pg_ctl", ["status", "-D", dataDir], { quiet: true }).status === 0;
}

function start() {
  if (isRunning()) {
    console.log(`PostgreSQL is already running on 127.0.0.1:${port}.`);
    return;
  }
  // -w waits until the server accepts connections; the server itself stays up after this script exits.
  const r = run("pg_ctl", ["start", "-w", "-t", "60", "-D", dataDir, "-l", logFile, "-o", `-p ${port} -h 127.0.0.1`], { detach: true });
  if (r.status !== 0 || !isRunning()) {
    console.error(`Could not start PostgreSQL. See ${logFile}`);
    process.exit(1);
  }
  console.log(`PostgreSQL is running on 127.0.0.1:${port} (data: ${dataDir}).`);
}

function stop() {
  if (!isRunning()) {
    console.log("PostgreSQL is not running.");
    return;
  }
  run("pg_ctl", ["stop", "-w", "-D", dataDir, "-m", "fast"], { detach: true });
  console.log("PostgreSQL stopped.");
}

/** Sets KEY=value in .env.local, keeping every other line. */
function writeEnv(key, value) {
  const line = `${key}="${value}"`;
  let text = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
  const re = new RegExp(`^${key}=.*$`, "m");
  text = re.test(text) ? text.replace(re, line) : `${text}${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`;
  writeFileSync(envFile, text);
}

async function setup() {
  if (existsSync(path.join(dataDir, "PG_VERSION"))) {
    console.log(`A database cluster already exists in ${dataDir}.`);
    start();
    return;
  }
  mkdirSync(dataRoot, { recursive: true });
  const password = randomBytes(24).toString("base64url");
  const pwFile = path.join(tmpdir(), `sabari-pg-${process.pid}.txt`);
  writeFileSync(pwFile, password, { mode: 0o600 });
  try {
    const r = run("initdb", ["-D", dataDir, "-U", user, "--pwfile", pwFile, "-A", "scram-sha-256", "-E", "UTF8", "--locale=C"], { quiet: true });
    if (r.status !== 0) {
      console.error(r.stdout, r.stderr);
      process.exit(1);
    }
  } finally {
    rmSync(pwFile, { force: true });
  }
  start();
  // create the application database with the pg driver (no psql binary needed)
  const { default: pg } = await import("pg");
  const client = new pg.Client({ host: "127.0.0.1", port, user, password, database: "postgres" });
  await client.connect();
  await client.query(`CREATE DATABASE ${database}`);
  await client.end();
  writeEnv("DATABASE_URL", `postgresql://${user}:${password}@127.0.0.1:${port}/${database}`);
  console.log(`Created database "${database}" and wrote DATABASE_URL to .env.local.`);
  console.log(`Next: npx prisma migrate deploy  (or npm run db:migrate)`);
}

ensureBinaries();
const cmd = process.argv[2] ?? "status";
if (cmd === "setup") await setup();
else if (cmd === "start") start();
else if (cmd === "stop") stop();
else if (cmd === "status") console.log(isRunning() ? `PostgreSQL is running on 127.0.0.1:${port} (data: ${dataDir}).` : "PostgreSQL is not running.");
else {
  console.error("Usage: node scripts/db.mjs setup|start|stop|status");
  process.exit(1);
}
