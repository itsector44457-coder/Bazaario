import type { Metadata } from "next";
import type { ReactNode } from "react";
import { absoluteUrl } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "Search Products & Local Stores",
  description:
    "Search for groceries, electronics, fashion, medicines and more from local stores near you. Filter by category, price, rating and delivery time.",
  alternates: {
    canonical: absoluteUrl("/search"),
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    title: "Search Products & Local Stores | Bazaario",
    description:
      "Find products and local stores near you on Bazaario — hyperlocal marketplace.",
    url: absoluteUrl("/search"),
    siteName: "Bazaario",
  },
};

export default function SearchLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
