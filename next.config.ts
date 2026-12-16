import type { NextConfig } from "next";
const config: NextConfig = { distDir: process.env.NEXT_DIST_DIR || ".next", output: "standalone", outputFileTracingExcludes: { "/*": ["./data/**/*", "./.ops/**/*", "./tests/**/*", "./artifacts/**/*", "./.env*"] }, poweredByHeader: false, serverExternalPackages: ["proper-lockfile", "nodemailer", "smtp-server", "mailparser"], async headers() { return [{source:"/:path*",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"},{key:"Referrer-Policy",value:"same-origin"}]}]; } };
export default config;
