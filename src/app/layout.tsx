import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Finance Hub",
  description: "Finance Hub - Custom Financial Widget Generator",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`antialiased`}
      >
        <Toaster richColors closeButton duration={4000} position="bottom-right" />

        {children}
      </body>
    </html>
  );
}
