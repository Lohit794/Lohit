import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RRB Practice 50 • Maths & Reasoning in Telugu and English",
  description: "Try three free practice questions for railway exams. Explore the ₹29 PDF with 50 original maths and reasoning questions and worked solutions in Telugu and English.",
  icons: {icon: "/favicon.svg", shortcut:"/favicon.svg"},
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#082535" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
