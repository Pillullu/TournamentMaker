import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AccountProvider from "@/components/AccountProvider";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";
import "./globals.css";
import "./campeonatos/competition.css";
import "./scoreboard.css";
import "./mobile.css";

export const metadata: Metadata = {
  title: "TournamentMaker",
  description: "Crie, organize e acompanhe campeonatos.",
  appleWebApp: { capable: true, title: "TournamentMaker", statusBarStyle: "black" },
  icons: { apple: "/app-icons/apple-touch-icon.png?v=3" },
};

export const viewport: Viewport = { themeColor: "#171717", viewportFit: "cover" };

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                document.documentElement.dataset.theme =
                  localStorage.getItem("theme") === "dark"
                    ? "dark"
                    : "light";
              } catch {}
            `,
          }}
        />
      </head>

      <body>
        <AccountProvider>
          <Header />

          <div className="app-layout">
            <Sidebar />

            <div className="workspace">
              {children}
              <Footer />
            </div>
          </div>
        </AccountProvider>
      </body>
    </html>
  );
}