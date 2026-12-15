import type { Metadata } from "next";
import type { ReactNode } from "react";
import RoleGuard from "@/components/auth/RoleGuard";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Track and manage all your Bazaario orders.",
  robots: { index: false, follow: false },
};

export default function OrdersLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="shopper">{children}</RoleGuard>;
}
