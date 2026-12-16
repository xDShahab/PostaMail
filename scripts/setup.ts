import "../src/lib/env";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { transaction, audit } from "../src/lib/store";
import { hashPassword } from "../src/lib/security";
import { password } from "../src/lib/validation";
import { z } from "zod";
const rl = createInterface({ input: stdin, output: stdout });
try {
  const email = z.email().parse(process.env.ADMIN_EMAIL || await rl.question("Admin email: "));
  const pass = password.parse(process.env.ADMIN_PASSWORD || await rl.question("Admin password (12+ characters; input is visible): "));
  await transaction(db => { if (db.admin) throw new Error("Admin already exists. Setup does not overwrite existing credentials."); db.admin = { email, passwordHash: hashPassword(pass) }; audit(db, "setup", "Administrator created"); });
  console.log("Administrator created. Start the web app with npm run dev.");
} finally { rl.close(); }
