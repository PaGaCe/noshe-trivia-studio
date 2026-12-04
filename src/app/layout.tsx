import type { Metadata } from "next";
import "./globals.css";
import "./advanced-rounds.css";

export const metadata: Metadata = {
  title: "¡Noshe de Trivia! Studio",
  description:
    "Crea, organiza y presenta concursos de preguntas y pruebas en directo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
