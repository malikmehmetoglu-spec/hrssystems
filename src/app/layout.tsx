import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "حُرّاس الطفولة | المنصة الموحّدة لإدارة الحالات والصون",
  description:
    "النظام المؤسسي الموحّد لإدارة حالات حماية الطفولة ووحدة الصون المشفّرة — Child Guardians",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${rubik.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f2f6fa] text-[#131b24] selection:bg-[#00b4d8]/20">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
