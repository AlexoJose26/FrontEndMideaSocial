import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "BookNook",
  description:
    "A rede social para leitores descobrirem livros, partilharem leituras e escreverem críticas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <body className="min-h-[100dvh] bg-[var(--background)] text-[var(--foreground)] antialiased">
        <Providers>
          <div className="min-h-[100dvh] w-full overflow-x-hidden">
            <main className="min-h-[100dvh] w-full">
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
