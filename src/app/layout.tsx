import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import InstallPortal from "@/components/install-portal";
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});
export const metadata: Metadata = {
  title: { default: "EduPortal | A place to grow", template: "%s | EduPortal" },
  description:
    "A connected school community. Access your teacher, parent or student portal.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${jakarta.variable} min-h-screen antialiased`}>
        <InstallPortal />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-4"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
