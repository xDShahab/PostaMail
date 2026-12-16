import { resolveMx, resolveTxt } from "node:dns/promises";
import type { Domain } from "./types";
export function records(domain: Domain) {
  const hostname = process.env.MAIL_HOSTNAME || "mail.example.com";
  const ip = process.env.MAIL_PUBLIC_IP;
  return [
    { type: "MX", name: domain.name, value: `10 ${hostname}`, help: "مقصد دریافت پیام" },
    { type: "TXT", name: domain.name, value: ip ? `v=spf1 ip4:${ip} -all` : "v=spf1 ip4:YOUR_SERVER_IP -all", help: "اجازه ارسال از IP سرور؛ رکورد SPF موجود را ادغام کنید" },
    { type: "TXT", name: `${domain.selector}._domainkey.${domain.name}`, value: `v=DKIM1; k=rsa; p=${domain.publicKey}`, help: "کلید عمومی امضای ایمیل" },
    { type: "TXT", name: `_dmarc.${domain.name}`, value: "v=DMARC1; p=none", help: "شروع با حالت پایش؛ سپس سیاست سخت‌گیرانه‌تر" },
  ];
}
export async function checkDns(domain: Domain) {
  const errors: string[] = [];
  async function safe<T>(label: string, fn: () => Promise<T>, fallback: T) { try { return await fn(); } catch { errors.push(label); return fallback; } }
  const [mx, txt, dkim, dmarc] = await Promise.all([
    safe("رکورد MX یافت نشد", () => resolveMx(domain.name), []), safe("رکورد SPF یافت نشد", () => resolveTxt(domain.name), []),
    safe("رکورد DKIM یافت نشد", () => resolveTxt(`${domain.selector}._domainkey.${domain.name}`), []), safe("رکورد DMARC یافت نشد", () => resolveTxt(`_dmarc.${domain.name}`), []),
  ]);
  const spfs = txt.map(a => a.join("")).filter(v => v.startsWith("v=spf1 "));
  return { checkedAt: new Date().toISOString(), mx: !!process.env.MAIL_HOSTNAME && mx.some(r => r.exchange.toLowerCase() === process.env.MAIL_HOSTNAME!.toLowerCase()), spf: !!process.env.MAIL_PUBLIC_IP && spfs.length === 1 && spfs[0].split(/\s+/).includes(`ip4:${process.env.MAIL_PUBLIC_IP}`), dkim: dkim.some(v => v.join("").replace(/\s/g, "").includes(`p=${domain.publicKey}`)), dmarc: dmarc.some(v => /^v=DMARC1\s*;/.test(v.join(""))), errors };
}
