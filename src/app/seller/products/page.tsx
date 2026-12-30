'use client';

import { useRouter } from 'next/navigation';
import SellerProductsView from '@/components/seller-products/SellerProductsView';

export default function SellerProductsPage() {
  const router = useRouter();
  return (
    <SellerProductsView onOpenAddProduct={() => router.push('/seller/add-product')} />
  );
}
