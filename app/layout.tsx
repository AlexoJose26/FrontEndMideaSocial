import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Providers } from "./providers";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <body className="min-h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100 transition-colors duration-300">

        <Providers>
          <Navbar />

          <main className="max-w-7xl mx-auto px-4 pt-24 pb-10">
            {children}
          </main>
        </Providers>

      </body>
    </html>
  );
}
