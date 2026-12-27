import type { Metadata } from "next";
import type { ReactNode } from "react";
import { absoluteUrl } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "Rent Products Near You",
  description:
    "Rent electronics, furniture, cameras, equipment and more from local stores near you on Bazaario. Compare daily rental prices, deposits and availability.",
  keywords: [
    "rent products near me",
    "equipment rental",
    "electronics rental",
    "furniture rental",
    "camera rental",
    "Bazaario rentals",
  ],
  alternates: {
    canonical: absoluteUrl("/rental"),
  },
  openGraph: {
    type: "website",
    title: "Rent Products Near You | Bazaario",
    description:
      "Affordable product rentals from local stores — electronics, furniture, cameras, equipment and more.",
    url: absoluteUrl("/rental"),
    siteName: "Bazaario",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rent Products Near You | Bazaario",
    description:
      "Affordable product rentals from local stores near you on Bazaario.",
  },
};

export default function RentalLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
