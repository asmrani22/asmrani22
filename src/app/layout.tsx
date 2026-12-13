import type { Metadata } from "next";
import { headers } from "next/headers";
import { Tajawal } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import PwaServiceWorker from "@/components/PwaServiceWorker";
import AppInstallPrompt from "@/components/AppInstallPrompt";
import CopyrightFooter from "@/components/CopyrightFooter";

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-tajawal",
});

export async function generateMetadata(): Promise<Metadata> {
  const title = "مدير الورشة - Workshop Manager";
  const description =
    "نظام متكامل لإدارة ورشة صيانة الهواتف المحمولة: تذاكر الصيانة، المخزون، المصروفات، وتتبع العملاء — Workshop Manager";

  // Derive the absolute site URL from the incoming request so Open Graph
  // image URLs are absolute on any host (preview domain, custom domain, …).
  let base = "https://localhost:4000";
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    if (host) {
      const proto = h.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
      base = `${proto}://${host}`;
    }
  } catch {
    // Prerender fallback — keep the default base above.
  }

  return {
    metadataBase: new URL(base),
    title,
    description,
    applicationName: title,
    manifest: "/manifest.json",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/workshop-manager-icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/workshop-manager-icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: "/workshop-manager-apple-touch-icon.png",
    },
    appleWebApp: {
      capable: true,
      title: "مدير الورشة",
      statusBarStyle: "black-translucent",
    },
    openGraph: {
      title,
      description,
      url: base,
      siteName: title,
      locale: "ar_EG",
      type: "website",
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: "مدير الورشة - Workshop Manager",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.jpg"],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body
        className={`${tajawal.variable} font-sans antialiased bg-background text-foreground min-h-screen`}
      >
        <TooltipProvider>
          <Toaster position="top-center" richColors />
          <PwaServiceWorker />
          <AppInstallPrompt />
          <div className="min-h-screen flex flex-col">
            <div className="flex-1 flex flex-col min-h-0 w-full">{children}</div>
            <CopyrightFooter />
          </div>
        </TooltipProvider>
        {/* WARNING FOR AGENT: DO NOT REMOVE THIS SCRIPT */}
        <Script src="https://cdn.jsdelivr.net/gh/IdeavoAI/ideavo-scripts@latest/scripts/ideavo.min.js" />
      </body>
    </html>
  );
}
