import SellerVerificationPage from '@/app/seller-verification/page';

interface SellerVerificationRouteProps {
  searchParams?: Promise<{
    submitted?: string | string[];
    documentsPending?: string | string[];
  }>;
}

export default function SellerVerificationRoute({ searchParams }: SellerVerificationRouteProps) {
  return <SellerVerificationPage searchParams={searchParams} />;
}
