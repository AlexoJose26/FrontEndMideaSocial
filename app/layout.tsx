import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata = {
  title: "MideaSocial",
  description: "Plataforma estilo Goodreads",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt">
      <body className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">

        <Navbar />

        <main className="max-w-6xl mx-auto p-6 mt-24">
          {children}
        </main>

      </body>
    </html>
  );
}
