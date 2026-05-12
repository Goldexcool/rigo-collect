import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppProviders } from "@/components/AppProviders";
import { Layout } from "@/components/Layout";

export const metadata: Metadata = {
  title: "Rigo Collect API Tester",
  description: "Internal testing dashboard for the Rigo Collect Merchant API",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppProviders>
          <Layout>{children}</Layout>
        </AppProviders>
      </body>
    </html>
  );
}
