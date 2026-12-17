import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "clipNG: get paid for the views you bring",
    template: "%s · clipNG",
  },
  description:
    "clipNG pays Nigerian creators for verified views on TikTok, Instagram, YouTube, Facebook and X. Brands only pay for real reach.",
};

export const viewport: Viewport = {
  themeColor: "#14213d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="min-h-full bg-navy-900 text-cream-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
