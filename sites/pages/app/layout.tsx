import type { Metadata } from "next";
import RootLayout from "../../../src/app/layout";
export const metadata: Metadata = {
  title: "PostaMail | ایمیل شما، زیرساخت شما",
  description:
    "سرویس متن‌باز مدیریت دامنه، وب‌میل، SMTP و API روی سرور شخصی با ذخیره‌سازی JSON.",
  icons: {
    icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/brand/postamail-mark.png`,
  },
};
export default RootLayout;
