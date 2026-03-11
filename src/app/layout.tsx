import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/toaster";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  title: "公司团建活动投票与决策系统",
  description: "员工可提交团建建议、投票、评论，实时查看统计和排行榜",
  keywords: ["团建", "投票", "活动"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`antialiased min-h-screen`}>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">{children}</main>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
