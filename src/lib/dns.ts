import { Resolver } from "node:dns/promises";
import type { Domain } from "./types";
function resolver() { const dns = new Resolver({ timeout: 2500, tries: 2 }); if (process.env.MAIL_DNS_SERVERS) dns.setServers(process.env.MAIL_DNS_SERVERS.split(",").map(v => v.trim()).filter(Boolean)); return dns; }
export function connectionSettings() { return { hostname: process.env.MAIL_HOSTNAME || "localhost", publicIp: process.env.MAIL_PUBLIC_IP || null, inboundPort: Number(process.env.SMTP_INBOUND_PORT || 2525), submissionPort: Number(process.env.SMTP_SUBMISSION_PORT || 2587), implicitPort: process.env.SMTP_IMPLICIT_PORT ? Number(process.env.SMTP_IMPLICIT_PORT) : null, tls: !!(process.env.SMTP_TLS_KEY && process.env.SMTP_TLS_CERT), public: !!process.env.SMTP_BIND && !["127.0.0.1", "::1"].includes(process.env.SMTP_BIND) }; }
export function records(domain: Domain) {
  const hostname = process.env.MAIL_HOSTNAME || "mail.example.com";
  const ip = process.env.MAIL_PUBLIC_IP;
  const entries = [
    { type: "MX", name: domain.name, value: `10 ${hostname}`, help: "مقصد دریافت پیام" },
    { type: "TXT", name: domain.name, value: ip ? `v=spf1 ip4:${ip} -all` : "v=spf1 ip4:YOUR_SERVER_IP -all", help: "اجازه ارسال از IP سرور؛ رکورد SPF موجود را ادغام کنید" },
    { type: "TXT", name: `${domain.selector}._domainkey.${domain.name}`, value: `v=DKIM1; k=rsa; p=${domain.publicKey}`, help: "کلید عمومی امضای ایمیل" },
    { type: "TXT", name: `_dmarc.${domain.name}`, value: "v=DMARC1; p=none", help: "شروع با حالت پایش؛ سپس سیاست سخت‌گیرانه‌تر" },
  ];
  if (hostname.endsWith(`.${domain.name}`)) entries.unshift({ type: "A", name: hostname, value: ip || "YOUR_SERVER_IP", help: "میزبان SMTP؛ پروکسی CDN خاموش / DNS only" });
  return entries;
}
export async function serverDiagnostics() {
  const dns = resolver(); const { hostname, publicIp } = connectionSettings(); const errors: string[] = [];
  const addresses = await dns.resolve4(hostname).catch(() => { errors.push("رکورد A میزبان SMTP یافت نشد."); return [] as string[]; });
  const ptrNames = publicIp ? await dns.reverse(publicIp).catch(() => { errors.push("رکورد PTR سرور یافت نشد."); return [] as string[]; }) : [];
  const a = !!publicIp && addresses.includes(publicIp);
  const ptr = a && ptrNames.some(name => name.toLowerCase().replace(/\.$/, "") === hostname.toLowerCase().replace(/\.$/, ""));
  if (publicIp && !ptr) errors.push(`PTR باید توسط شرکت میزبان به ${hostname} تغییر کند.`);
  return { checkedAt: new Date().toISOString(), hostname, publicIp, addresses, ptrNames, a, ptr, errors };
}
export async function checkDns(domain: Domain) {
  const dns = resolver();
  const errors: string[] = [];
  async function safe<T>(label: string, fn: () => Promise<T>, fallback: T) { try { return await fn(); } catch { errors.push(label); return fallback; } }
  const [mx, txt, dkim, dmarc] = await Promise.all([
    safe("رکورد MX یافت نشد", () => dns.resolveMx(domain.name), []), safe("رکورد SPF یافت نشد", () => dns.resolveTxt(domain.name), []),
    safe("رکورد DKIM یافت نشد", () => dns.resolveTxt(`${domain.selector}._domainkey.${domain.name}`), []), safe("رکورد DMARC یافت نشد", () => dns.resolveTxt(`_dmarc.${domain.name}`), []),
  ]);
  const spfs = txt.map(a => a.join("")).filter(v => v.startsWith("v=spf1 "));
  return { checkedAt: new Date().toISOString(), mx: !!process.env.MAIL_HOSTNAME && mx.some(r => r.exchange.toLowerCase() === process.env.MAIL_HOSTNAME!.toLowerCase()), spf: !!process.env.MAIL_PUBLIC_IP && spfs.length === 1 && spfs[0].split(/\s+/).includes(`ip4:${process.env.MAIL_PUBLIC_IP}`), dkim: dkim.some(v => v.join("").replace(/\s/g, "").includes(`p=${domain.publicKey}`)), dmarc: dmarc.some(v => /^v=DMARC1\s*;/.test(v.join(""))), errors };
}
