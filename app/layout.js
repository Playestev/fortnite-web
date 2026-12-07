import { Geist, Geist_Mono } from "next/font/google";
import CookieNotice from "@/components/CookieNotice";
import PwaServiceWorker from "@/components/PwaServiceWorker";
import { NovemberThemeSync } from "./_components/NovemberTheme";
import "./globals.css";
import "./november-theme.css";
import "./christmas-theme.css";
import GkgGuide from "./_components/GkgGuide";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "GankerGames",
    template: "%s | GankerGames",
  },
  description:
    "Comunidad, perfil, noticias y tienda Fortnite de GankerGames.",
  applicationName: "GankerGames",
  icons: {
    icon: [
      {
        url: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#00150a",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NovemberThemeSync />
        <PwaServiceWorker />
        {children}
        <GkgGuide />
        <CookieNotice />
      </body>
    </html>
  );
}
