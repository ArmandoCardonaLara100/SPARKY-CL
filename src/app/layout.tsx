import type { Metadata } from "next";
import "./globals.css";
import ThemeRegistry from "@/components/ui/ThemeRegistry";
import { AuthProvider } from "@/components/ui/AuthProvider";

export const metadata: Metadata = {
  title: "Sparky.CL — Sistema de Gestión Empresarial",
  description: "Sistema de gestión empresarial moderno",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full">
      <body className="min-h-full">
        <ThemeRegistry>
          <AuthProvider>{children}</AuthProvider>
        </ThemeRegistry>
      </body>
    </html>
  );
}
