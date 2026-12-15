'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import ProductBreadcrumb from './ProductBreadcrumb';
import ProductGallery, { GalleryMediaItem } from './ProductGallery';
import ProductInfo, { ColorOption } from './ProductInfo';
import MerchantContactCard from './MerchantContactCard';
import ProductOffersCard from './ProductOffersCard';
import ProductDetailsTabs from './ProductDetailsTabs';
import CustomerReviewsCard, { ReviewItem } from './CustomerReviewsCard';
import MoreFromSeller, { SellerProductItem } from './MoreFromSeller';
import { useProduct, useTrendingProducts } from '@/lib/hooks/useProducts';

interface ProductDetailViewProps {
  productId?: string;
  onAddToCart?: (product: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    quantity: number;
    color: string;
    fulfilment: string;
    image?: string;
    shopName?: string;
    shopId?: string;
  }) => void;
  onBuyNow?: (product: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    quantity: number;
    color: string;
    fulfilment: string;
    image?: string;
    shopName?: string;
    shopId?: string;
  }) => void;
  onSelectMoreProduct?: (product: SellerProductItem) => void;
  className?: string;
}

export default function ProductDetailView({
  productId,
  onAddToCart,
  onBuyNow,
  onSelectMoreProduct,
  className = '',
}: ProductDetailViewProps) {
  const router = useRouter();
  const { data: trendingList } = useTrendingProducts();
  const resolvedId = productId || trendingList?.[0]?.id || '';
  const { data: product, isLoading } = useProduct(resolvedId);

  const activeName = product?.name || 'Wireless ANC Headphones – 40h Battery';
  const activePrice = product ? Number(product.price) : 2499;
  const activeOriginal = product?.original_price ? Number(product.original_price) : 3199;
  const discountPct =
    product?.discount_percentage ??
    (activeOriginal > activePrice
      ? Math.round(((activeOriginal - activePrice) / activeOriginal) * 100)
      : 0);
  const activeImages =
    product?.images && product.images.length > 0
      ? product.images
      : ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85'];

  const mediaItems: GalleryMediaItem[] = activeImages.map((src, idx) => ({
    id: `m-${idx}`,
    type: 'image',
    src,
    alt: `${activeName} view ${idx + 1}`,
  }));

  const colorOptions: ColorOption[] | undefined =
    product?.variants && product.variants.length > 0
      ? product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          hex: v.dotColor || '#18181b',
        }))
      : undefined;

  const reviews: ReviewItem[] | undefined =
    product?.reviews && product.reviews.length > 0
      ? product.reviews.map((r) => ({
          id: r.id,
          author: r.user_name || 'Verified Shopper',
          avatar:
            r.avatar_url ||
            'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
          verified: r.is_verified_purchase ?? true,
          rating: Number(r.rating) || 5,
          comment: r.comment,
        }))
      : undefined;

  const moreProducts: SellerProductItem[] | undefined =
    product?.more_from_seller && product.more_from_seller.length > 0
      ? product.more_from_seller.map((mp) => ({
          id: mp.id,
          name: mp.name,
          price: Number(mp.price),
          image:
            mp.images?.[0] ||
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
          bgColor: '#edf5ee',
        }))
      : undefined;

  const payload = (quantity: number, color: string, fulfilment: 'delivery' | 'pickup') => ({
    id: product?.id || resolvedId || 'prod-wireless-anc',
    name: activeName,
    price: activePrice,
    originalPrice: activeOriginal > activePrice ? activeOriginal : undefined,
    quantity,
    color,
    fulfilment,
    image: activeImages[0],
    shopName: product?.shop_name || 'Sharma Electronics',
    shopId: product?.shop_id,
  });

  if (isLoading && resolvedId) {
    return (
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 ${className}`}>
        <div className="h-6 w-64 bg-gray-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 h-[420px] rounded-3xl bg-gray-100 animate-pulse" />
          <div className="lg:col-span-4 h-[420px] rounded-3xl bg-gray-100 animate-pulse" />
          <div className="lg:col-span-3 h-[300px] rounded-3xl bg-gray-100 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 space-y-6 sm:space-y-8 ${className}`}>
      <ProductBreadcrumb
        category={product?.category_name || 'Electronics'}
        subCategory={product?.brand || product?.tag || 'Featured'}
        productName={activeName}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
        <div className="lg:col-span-5 w-full">
          <ProductGallery
            discountText={discountPct > 0 ? `${discountPct}% OFF` : undefined}
            mediaItems={mediaItems}
          />
        </div>

        <div className="lg:col-span-4 w-full">
          <ProductInfo
            shopId={product?.shop_id}
            sellerName={product?.shop_name || 'Sharma Electronics'}
            title={activeName}
            rating={Number(product?.rating) || 4.6}
            ratingsCount={Number(product?.reviews_count) || 214}
            reviewsCount={product?.reviews?.length ?? Number(product?.reviews_count) ?? 0}
            price={activePrice}
            originalPrice={activeOriginal > activePrice ? activeOriginal : activePrice}
            saveAmount={Math.max(0, activeOriginal - activePrice)}
            stockCount={Number(product?.stock_count) || 10}
            colorOptions={colorOptions}
            onAddToCart={(q, c, f) => onAddToCart?.(payload(q, c, f))}
            onBuyNow={(q, c, f) => onBuyNow?.(payload(q, c, f))}
          />
        </div>

        <div className="lg:col-span-3 w-full space-y-4">
          <MerchantContactCard
            storeName={product?.shop_name || 'Sharma Electronics'}
            location={`${product?.shop_address || 'Lokhandwala, Andheri W'} · ${product?.store_distance || '1.2 km'}`}
            openUntil={
              product?.shop_close_time
                ? `Open till ${product.shop_close_time.slice(0, 5)}`
                : 'Open till 9:30 PM'
            }
            rating={Number(product?.shop_rating) || 4.6}
            phone={product?.shop_phone || '+91 98330 21045'}
            image={product?.shop_photo}
            onChatWithSeller={() =>
              router.push(
                product?.shop_id ? `/messages?shopId=${encodeURIComponent(product.shop_id)}` : '/messages'
              )
            }
          />
          <ProductOffersCard />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start pt-2">
        <div className="lg:col-span-7 w-full">
          <ProductDetailsTabs
            description={product?.description}
            brand={product?.brand || 'Bazaario Verified'}
            specs={product?.specs}
            features={product?.features}
            shopName={product?.shop_name || 'Sharma Electronics'}
            shopAddress={product?.shop_address || 'Lokhandwala, Andheri West'}
            deliveryEta={product?.delivery_eta || '30-45 mins'}
          />
        </div>
        <div className="lg:col-span-5 w-full">
          <CustomerReviewsCard
            productId={product?.id}
            averageRating={Number(product?.rating) || 4.6}
            totalRatingsCount={Number(product?.reviews_count) || 0}
            reviews={reviews}
          />
        </div>
      </div>

      <div className="pt-2 pb-20 lg:pb-0">
        <MoreFromSeller
          shopId={product?.shop_id}
          sellerName={product?.shop_name || 'Sharma Electronics'}
          products={moreProducts}
          onSelectProduct={
            onSelectMoreProduct ??
            ((p) => router.push(`/product?id=${encodeURIComponent(p.id)}`))
          }
        />
      </div>

      {/* Mobile sticky bottom bar */}
      <div className="fixed bottom-16 left-0 right-0 z-40 bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center gap-3 lg:hidden">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-gray-500 truncate">{activeName}</p>
          <p className="text-base font-extrabold text-gray-950 leading-tight">
            ₹{activePrice.toLocaleString('en-IN')}
            {activeOriginal > activePrice && (
              <span className="text-xs font-normal text-gray-400 line-through ml-2">
                ₹{activeOriginal.toLocaleString('en-IN')}
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddToCart?.(payload(1, 'Default', 'delivery'))}
          className="px-4 py-3 rounded-2xl border-2 border-[#059669] text-[#059669] text-xs font-extrabold hover:bg-emerald-50 transition"
        >
          Add to Cart
        </button>
        <button
          type="button"
          onClick={() => onBuyNow?.(payload(1, 'Default', 'delivery'))}
          className="px-5 py-3 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold shadow-lg shadow-emerald-200 transition"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
