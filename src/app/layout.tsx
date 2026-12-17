import type { Metadata } from "next";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/600.css";
import "@fontsource/vazirmatn/700.css";
import "@fontsource/vazirmatn/800.css";
import "@fontsource/vazirmatn/900.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "./globals.css";
import "./workspace-v2.css";
export const metadata: Metadata = {
  title: "PostaMail | ایمیل شما، زیرساخت شما",
  description:
    "پلتفرم متن‌باز مدیریت چند دامنه، وب‌میل، SMTP امن و API ارسال ایمیل روی سرور شخصی با ذخیره‌سازی JSON.",
  icons: { icon: "/brand/postamail-mark.png" },
  openGraph: {
    title: "PostaMail — Your mail. Your infrastructure.",
    description:
      "پلتفرم متن‌باز ایمیل روی سرور خودتان؛ مدیریت دامنه، صندوق ورودی، SMTP و API.",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
