import type { Metadata } from "next";
import type { ReactNode } from "react";
import AccountProvider from "@/components/AccountProvider";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";
import "./globals.css";
import "./campeonatos/competition.css";
import "./scoreboard.css";

export const metadata: Metadata = {
  title: "TournamentMaker",
  description: "Crie, organize e acompanhe campeonatos.",
};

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