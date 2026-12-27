import type { Metadata } from "next";
import type { ReactNode } from "react";
import { absoluteUrl } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "Deals of the Day",
  description:
    "Today's best deals from local stores near you. Limited-time discounts on groceries, electronics, fashion, medicines and everyday essentials — only on Bazaario.",
  keywords: [
    "deals of the day",
    "today's offers",
    "best deals near me",
    "discount products",
    "local store deals",
    "flash sale",
    "Bazaario deals",
  ],
  alternates: {
    canonical: absoluteUrl("/deals"),
  },
  openGraph: {
    type: "website",
    title: "Deals of the Day | Bazaario",
    description:
      "Today's best deals from local stores near you. Limited-time discounts — only on Bazaario.",
    url: absoluteUrl("/deals"),
    siteName: "Bazaario",
  },
  twitter: {
    card: "summary_large_image",
    title: "Deals of the Day | Bazaario",
    description: "Flash deals from local stores. Grab them before time runs out!",
  },
};

export default function DealsLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
