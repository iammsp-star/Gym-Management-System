import type { Metadata, Viewport } from "next";
import "./globals.css";
import { gymConfig } from "@/config/gym.config";

export const metadata: Metadata = {
  title: `${gymConfig.gymName} - ${gymConfig.tagline}`,
  description: "Mobile-first gym management PWA for Indian gyms. QR check-ins, workout tracking, diet plans, fee collection, and WhatsApp integration.",
  keywords: ["gym", "fitness", "management", "PWA", "workout", "diet", "attendance"],
  authors: [{ name: gymConfig.gymName }],
  creator: gymConfig.gymName,
  publisher: gymConfig.gymName,
  robots: "index, follow",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://aapkagym.com",
    title: `${gymConfig.gymName} - ${gymConfig.tagline}`,
    description: "Mobile-first gym management PWA for Indian gyms",
    siteName: gymConfig.gymName,
  },
  twitter: {
    card: "summary_large_image",
    title: gymConfig.gymName,
    description: "Smart gym management for Indian gyms",
  },
  icons: {
    icon: "/icons/icon-192.svg",
    shortcut: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: gymConfig.gymName,
  },
  formatDetection: {
    telephone: true,
  },
};

export const viewport: Viewport = {
  themeColor: gymConfig.themeColors.primary,
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const themeStyle = {
    '--primary': gymConfig.themeColors.primary,
    '--primary-hover': gymConfig.themeColors.primaryHover,
    '--primary-light': gymConfig.themeColors.primaryLight,
    '--accent': gymConfig.themeColors.accent,
  } as React.CSSProperties;

  return (
    <html lang="en" className="h-full antialiased" style={themeStyle}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content={gymConfig.themeColors.primary} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={gymConfig.gymName} />
        <link rel="apple-touch-icon" href="/icons/icon-192.svg" />
        <link rel="icon" type="image/svg+xml" href="/icons/icon-192.svg" />
        
        {/* Service Worker Registration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js')
                    .then(reg => console.log('SW registered:', reg.scope))
                    .catch(err => console.log('SW registration failed:', err));
                });
              }
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}