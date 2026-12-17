import type { Metadata } from "next";
import Workspace from "@/components/workspace";
export const metadata: Metadata = {
  title: "پنل مدیریت | PostaMail",
  robots: { index: false, follow: false },
};
export default function AppPage() {
  return <Workspace />;
}
