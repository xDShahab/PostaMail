import { authenticate, type AuthenticateOptions } from "mailauth";
import { Resolver } from "node:dns/promises";
import type { MailAuthentication } from "../lib/types";
export async function authenticateInbound(raw: Buffer, peer: { ip: string; helo: string; sender: string }, customResolver?: AuthenticateOptions["resolver"]): Promise<MailAuthentication> {
  const resolver = new Resolver({ timeout: 2500, tries: 2 });
  if (process.env.MAIL_DNS_SERVERS) resolver.setServers(process.env.MAIL_DNS_SERVERS.split(",").map(v => v.trim()).filter(Boolean));
  const dns: AuthenticateOptions["resolver"] = customResolver || (async (name, rrtype) => {
    if (!["TXT", "A", "AAAA", "PTR"].includes(rrtype)) throw new Error("Unsupported authentication lookup");
    return await resolver.resolve(name, rrtype) as string[] | string[][];
  });
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      authenticate(raw, { ip: peer.ip, helo: peer.helo, sender: peer.sender, mta: process.env.MAIL_HOSTNAME || "localhost", trustReceived: false, resolver: dns, maxElapsedTime: 8000, maxSignatures: 5, maxResolveCount: 10, disableBimi: true, rejectRsaSha1: true }),
      new Promise<never>((_, reject) => { deadline = setTimeout(() => { resolver.cancel(); reject(new Error("Authentication DNS timeout")); }, 15000); }),
    ]);
    return { spf: result.spf ? result.spf.status.result : "none", dkim: result.dkim.results.map(r => r.status.result), dmarc: result.dmarc ? result.dmarc.status.result : "none", policy: result.dmarc ? result.dmarc.policy : undefined, peerIp: peer.ip, checkedAt: new Date().toISOString() };
  } catch (error) {
    return { spf: "temperror", dkim: [], dmarc: "temperror", peerIp: peer.ip, checkedAt: new Date().toISOString(), error: error instanceof Error ? error.message : "Authentication unavailable" };
  } finally { if (deadline) clearTimeout(deadline); }
}
