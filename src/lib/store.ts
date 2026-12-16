import { mkdir, readFile, open, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import lockfile from "proper-lockfile";
import type { Database } from "./types";

export function dataPath() { return path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || "data"); }
function empty(): Database { return { version: 1, sessions: [], domains: [], mailboxes: [], messages: [], jobs: [], apiKeys: [], audit: [], loginAttempts: {} }; }
export async function transaction<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
  const dir = dataPath();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const release = await lockfile.lock(dir, { lockfilePath: path.join(dir, "database.lock"), realpath: false, retries: { retries: 100, minTimeout: 20, maxTimeout: 100 }, stale: 30000 });
  let temporary: string | undefined;
  try {
    let db: Database;
    try { db = JSON.parse(await readFile(path.join(dir, "database.json"), "utf8")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; db = empty(); }
    if (db.version !== 1 || !Array.isArray(db.domains) || !Array.isArray(db.messages)) throw new Error("Unsupported or damaged JSON database. Restore a verified backup.");
    const result = await fn(db);
    temporary = path.join(dir, `.write-${randomUUID()}.json`);
    const file = await open(/* turbopackIgnore: true */ temporary, "wx", 0o600);
    try { await file.writeFile(JSON.stringify(db, null, 2)); await file.sync(); } finally { await file.close(); }
    await rename(temporary, path.join(dir, "database.json"));
    temporary = undefined;
    // Sync the directory entry on systems which permit opening directories.
    if (process.platform !== "win32") { const directory = await open(dir, "r"); try { await directory.sync(); } finally { await directory.close(); } }
    return result;
  } finally { if (temporary) await unlink(temporary).catch(() => {}); await release(); }
}
export function audit(db: Database, action: string, detail: string) { db.audit.unshift({ id: randomUUID(), action, detail, at: new Date().toISOString() }); db.audit = db.audit.slice(0, 1000); }
