import type { Metadata } from "next";
import "./globals.css";
import "./orbit.css";
import "./arrival.css";
export const metadata: Metadata = {
  title: "Abhijith Krishna G · Developer",
  description:
    "Full-stack developer and MCA student in Bangalore. Building useful apps, exploring bioinformatics, and experimenting with technology.",
  icons: { icon: "/assets/hero.png" },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
