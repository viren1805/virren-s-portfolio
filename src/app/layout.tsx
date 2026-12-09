import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Viren Patidar — Web Developer & CS Student",
  description:
    "The portfolio of Viren Patidar, a web developer and computer science student building thoughtful digital experiences.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
