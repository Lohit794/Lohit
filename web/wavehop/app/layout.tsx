import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wavehop • Free video chat",
  description: "Meet someone new on a free, one-to-one video call or share a private call link. For adults 18 and over.",
  icons: {icon: "/favicon.svg", apple: "/icon-192.png"},
  manifest: "/manifest.webmanifest",
  appleWebApp:{capable:true, title:"Wavehop",statusBarStyle:"black-translucent"},
  referrer: "no-referrer",
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", themeColor:"#0d0e15",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
