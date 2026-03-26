import type { Metadata } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["300", "400", "500", "600"],
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: "Passport Photo Pro - AI-Powered Passport Photo Generator",
  description: "Generate print-ready passport photo sheets from your uploaded images. AI-powered background removal and image enhancement for professional results.",
  keywords: ["passport photo", "photo generator", "ID photo", "visa photo", "AI photo", "background removal", "print ready"],
  authors: [{ name: "Passport Photo Pro Team" }],
  icons: {
    icon: "https://res.cloudinary.com/dcajb02df/image/upload/v1753960691/logo_pyncju.png",
  },
  openGraph: {
    title: "Passport Photo Pro",
    description: "AI-powered passport photo sheet generator",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Passport Photo Pro",
    description: "AI-powered passport photo sheet generator",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="https://cdn.jsdelivr.net/npm/emailjs-com@3/dist/email.min.js" async></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                if (typeof window !== 'undefined' && window.emailjs) {
                  window.emailjs.init("XJqjmVHK4ISEX0Zam");
                }
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${dmSans.variable} ${playfairDisplay.variable} font-sans antialiased`}
        style={{ 
          fontFamily: 'var(--font-dm-sans), sans-serif',
          backgroundColor: '#faf7f2',
          color: '#1c1a17',
          minHeight: '100vh'
        }}
      >
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
