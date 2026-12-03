import type { Metadata, Viewport } from "next";
import { Orbitron } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import "./globals.css";

const display = Orbitron({ subsets: ["latin"], weight: ["500", "700", "900"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Leader's Drive",
  description: "Gamified onboarding for new leaders: build your car mission by mission.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#04140f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={display.variable}>
      <body className="font-sans antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
