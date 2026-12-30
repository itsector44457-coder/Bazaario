import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function LegacySellerAddProductPage() {
  redirect('/seller/add-product');
}
