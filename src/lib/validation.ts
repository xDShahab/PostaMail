import { z } from "zod";
import { domainToASCII } from "node:url";
export const domainName = z.string().trim().transform(v => domainToASCII(v.toLowerCase())).refine(v => v.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(v), "دامنه معتبر وارد کنید؛ بدون https یا مسیر.");
export const password = z.string().min(12, "رمز باید حداقل ۱۲ کاراکتر باشد.").max(128);
export const mailInput = z.object({ mailboxId: z.string().uuid(), to: z.array(z.email()).min(1).max(20), subject: z.string().min(1).max(500).refine(v => !/[\r\n]/.test(v)), text: z.string().min(1).max(500000), html: z.string().max(500000).optional(), expiresInMinutes: z.number().int().min(1).max(1440).default(1440) });
