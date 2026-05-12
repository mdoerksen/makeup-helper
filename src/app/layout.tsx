import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Press_Start_2P, VT323 } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const pressStart = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--font-pixel" });
const vt323 = VT323({ subsets: ["latin"], weight: "400", variable: "--font-vt323" });

export const metadata: Metadata = {
  title: "Makeup Assistant",
  description: "Makeup artist booking & inbox manager",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className={`${geist.variable} ${pressStart.variable} ${vt323.variable} font-sans antialiased`}>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
