import type { Metadata } from "next";
import "./globals.css"; // <— global CSS di-import di sini
import Providers from "./providers";
import NavBar from "./components/NavBar";

export const metadata: Metadata = {
  title: "F1 Race — Web",
  description: "F1 race simulation & container drag-and-drop (web)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <NavBar />
          <main className="container">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
