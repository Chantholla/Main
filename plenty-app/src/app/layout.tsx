import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Plenty — variatie op je bord",
  description:
    "Plenty helpt je een gevarieerd dieet van groente, fruit en kruiden op te bouwen.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#3e8562",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const classes = [inter.variable, sora.variable, "h-full", "antialiased"];
  if (user?.darkMode) classes.push("dark");
  if (user?.largerText) classes.push("large-text");

  return (
    <html lang="nl" className={classes.join(" ")}>
      <body className="min-h-full flex flex-col bg-bg-app text-ink">
        {children}
      </body>
    </html>
  );
}
