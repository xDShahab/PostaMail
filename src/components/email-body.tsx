"use client";
import { useEffect, useState } from "react";
import { LoaderCircle, Image as ImageIcon, FileText } from "lucide-react";
export default function EmailBody({ id, text, hasHtml }: { id: string; text: string; hasHtml: boolean }) {
  const [document, setDocument] = useState(""); const [error, setError] = useState(""); const [remote, setRemote] = useState(false); const [plain, setPlain] = useState(false);
  useEffect(() => { setRemote(false); setPlain(false); setDocument(""); setError(""); }, [id]);
  useEffect(() => {
    if (!hasHtml) return; const controller = new AbortController(); setError(""); setDocument("");
    fetch(`/api/messages/body?id=${encodeURIComponent(id)}&remote=${remote ? "true" : "false"}`, { signal: controller.signal }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "متن پیام بارگیری نشد."); return data; }).then(data => setDocument(data.html)).catch(error => { if (error.name !== "AbortError") setError(error.message); });
    return () => controller.abort();
  }, [id, hasHtml, remote]);
  if (!hasHtml) return <div className="mail-text" dir="auto">{text || "این پیام بدنه متنی ندارد."}</div>;
  return <div className="email-body"><div className="email-body-controls"><button className="text-button" onClick={() => setPlain(!plain)}><FileText size={14}/>{plain ? "نمایش قالب ایمیل" : "نمایش متن ساده"}</button><button className="text-button" disabled={remote} onClick={() => setRemote(true)}><ImageIcon size={14}/>{remote ? "تصاویر خارجی فعال‌اند" : "بارگیری تصاویر خارجی"}</button></div>{error ? <div className="alert error" role="alert">{error}<button className="text-button" onClick={() => setPlain(true)}>نمایش متن ساده</button></div> : null}{plain ? <div className="mail-text" dir="auto">{text || "این پیام فقط نسخه HTML دارد. از «نمایش قالب ایمیل» استفاده کنید."}</div> : document ? <iframe key={`${id}-${remote}`} title="متن کامل ایمیل" className="email-frame" srcDoc={document} sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer"/> : !error ? <div className="email-loading"><LoaderCircle className="spin" size={18}/>در حال بارگیری پیام…</div> : null}</div>;
}
