import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PDFStudio — Edit PDFs Instantly",
  description: "Upload, annotate, draw, highlight and download PDFs in seconds. Pay only for what you use.",
  openGraph: {
    title: "PDFStudio — Edit PDFs Instantly",
    description: "Professional PDF editing in your browser. No installs. Pay-as-you-go.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
