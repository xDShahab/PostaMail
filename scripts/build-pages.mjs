import { cp, mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
const target = process.env.POSTAMAIL_DASHBOARD_URL;
if (!target || new URL(target).protocol !== "https:")
  throw Error(
    "Set POSTAMAIL_DASHBOARD_URL to your public HTTPS administrator URL, including /app.",
  );
const base = process.env.PAGES_BASE_PATH || "/PostaMail-Web-App";
if (!/^\/[A-Za-z0-9._-]+$/.test(base))
  throw Error(
    "PAGES_BASE_PATH must be a single repository path, like /PostaMail-Web-App.",
  );
await mkdir("sites/pages/public/brand", { recursive: true });
await cp(
  "public/brand/postamail-mark.png",
  "sites/pages/public/brand/postamail-mark.png",
);
const result = spawnSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", "build", "sites/pages"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_BASE_PATH: base,
      NEXT_PUBLIC_DASHBOARD_URL: target,
    },
  },
);
if (result.status !== 0) process.exit(result.status || 1);
await writeFile(path.resolve("sites/pages/out/.nojekyll"), "");
console.log(`Static landing exported at sites/pages/out; dashboard: ${target}`);
