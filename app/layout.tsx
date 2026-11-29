import type { Metadata } from "next";
import "./globals.css";
import "./dark-theme.css";

export const metadata: Metadata = {
  title: "Edu Class",
  description: "Learning Management System",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("educlass-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}