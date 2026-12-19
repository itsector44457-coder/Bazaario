'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { PackageX } from 'lucide-react';
import ProductBreadcrumb from './ProductBreadcrumb';
import ProductGallery, { GalleryMediaItem } from './ProductGallery';
import ProductInfo, { ColorOption } from './ProductInfo';
import MerchantContactCard from './MerchantContactCard';
import ProductOffersCard from './ProductOffersCard';
import ProductDetailsTabs from './ProductDetailsTabs';
import CustomerReviewsCard, { ReviewItem } from './CustomerReviewsCard';
import MoreFromSeller, { SellerProductItem } from './MoreFromSeller';
import { useProduct } from '@/lib/hooks/useProducts';
import { useShop } from '@/lib/hooks/useShops';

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
  const { data: product, isLoading } = useProduct(productId || '');

  const { data: shop } = useShop(product?.shop_id || '');

  if (isLoading && productId) {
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

  if (!product) {
    return (
      <div className={`max-w-xl mx-auto px-4 py-16 text-center space-y-3 ${className}`}>
        <PackageX className="w-12 h-12 text-gray-300 mx-auto" />
        <h2 className="text-lg font-extrabold text-gray-900">Product not found</h2>
        <p className="text-xs text-gray-500">
          This product may have been removed by the seller or the link is no longer valid.
        </p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
        >
          Back to home
        </button>
      </div>
    );
  }

  const activeName = product.name;
  const activePrice = Number(product.price);
  const activeOriginal = product.original_price ? Number(product.original_price) : undefined;
  const discountPct =
    product.discount_percentage ??
    (activeOriginal && activeOriginal > activePrice
      ? Math.round(((activeOriginal - activePrice) / activeOriginal) * 100)
      : 0);

  const mediaItems: GalleryMediaItem[] = (product.images ?? []).map((src, idx) => ({
    id: `m-${idx}`,
    type: 'image' as const,
    src,
    alt: `${activeName} view ${idx + 1}`,
  }));

  const colorOptions: ColorOption[] | undefined =
    product.variants && product.variants.length > 0
      ? product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          hex: v.dotColor || '#18181b',
        }))
      : undefined;

  const reviews: ReviewItem[] = (product.reviews ?? []).map((r) => ({
    id: r.id,
    author: r.user_name || 'Verified Shopper',
    avatar: r.avatar_url || undefined,
    verified: r.is_verified_purchase ?? true,
    rating: Number(r.rating) || 5,
    comment: r.comment,
  }));

  const shopOffers = (shop?.offers ?? []).map((o, idx) => ({
    id: o.code || `offer-${idx}`,
    text:
      o.discount_type === 'percent'
        ? `${o.discount_value}% off${o.min_order ? ` on orders above ₹${o.min_order.toLocaleString('en-IN')}` : ''}`
        : `Flat ₹${o.discount_value.toLocaleString('en-IN')} off${o.min_order ? ` on orders above ₹${o.min_order.toLocaleString('en-IN')}` : ''}`,
    code: o.code,
  }));

  const moreProducts: SellerProductItem[] = (product.more_from_seller ?? []).map((mp) => ({
    id: mp.id,
    name: mp.name,
    price: Number(mp.price),
    image: mp.images?.[0] || undefined,
  }));

  const payload = (quantity: number, color: string, fulfilment: 'delivery' | 'pickup') => ({
    id: product.id,
    name: activeName,
    price: activePrice,
    originalPrice: activeOriginal && activeOriginal > activePrice ? activeOriginal : undefined,
    quantity,
    color,
    fulfilment,
    image: product.images?.[0] || undefined,
    shopName: product.shop_name || undefined,
    shopId: product.shop_id,
  });

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 space-y-6 sm:space-y-8 ${className}`}>
      <ProductBreadcrumb
        category={product.category_name}
        subCategory={product.brand || product.tag || undefined}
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
            shopId={product.shop_id}
            sellerName={product.shop_name}
            title={activeName}
            rating={Number(product.rating) || undefined}
            ratingsCount={Number(product.reviews_count) || undefined}
            reviewsCount={reviews.length > 0 ? reviews.length : undefined}
            price={activePrice}
            originalPrice={activeOriginal && activeOriginal > activePrice ? activeOriginal : activePrice}
            saveAmount={activeOriginal ? Math.max(0, activeOriginal - activePrice) : undefined}
            stockCount={Number(product.stock_count) || 0}
            colorOptions={colorOptions}
            homeDelivery={product.fulfillment?.homeDelivery ?? product.has_delivery ?? true}
            storePickup={product.fulfillment?.storePickup ?? product.has_pickup ?? false}
            deliveryEta={product.delivery_eta || undefined}
            storeDistance={product.store_distance || undefined}
            onAddToCart={(q, c, f) => onAddToCart?.(payload(q, c, f))}
            onBuyNow={(q, c, f) => onBuyNow?.(payload(q, c, f))}
          />
        </div>

        <div className="lg:col-span-3 w-full space-y-4">
          <MerchantContactCard
            storeName={product.shop_name || shop?.name}
            location={
              product.shop_address
                ? `${product.shop_address}${product.store_distance ? ` · ${product.store_distance}` : ''}`
                : undefined
            }
            openUntil={
              product.shop_close_time
                ? `Open till ${product.shop_close_time.slice(0, 5)}`
                : shop?.close_time
                  ? `Open till ${shop.close_time.slice(0, 5)}`
                  : undefined
            }
            rating={
              Number(product.shop_rating) > 0
                ? Number(product.shop_rating)
                : shop?.rating
                  ? Number(shop.rating)
                  : undefined
            }
            phone={product.shop_phone || shop?.phone || undefined}
            image={product.shop_photo || shop?.photo_url || undefined}
            onChatWithSeller={() =>
              router.push(
                product.shop_id
                  ? `/messages?shopId=${encodeURIComponent(product.shop_id)}`
                  : '/messages'
              )
            }
          />
          <ProductOffersCard offers={shopOffers} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start pt-2">
        <div className="lg:col-span-7 w-full">
          <ProductDetailsTabs
            description={product.description}
            brand={product.brand}
            specs={product.specs}
            features={product.features}
            shopName={product.shop_name}
            shopAddress={product.shop_address}
            deliveryEta={product.delivery_eta}
          />
        </div>
        <div className="lg:col-span-5 w-full">
          <CustomerReviewsCard
            productId={product.id}
            averageRating={Number(product.rating) > 0 ? Number(product.rating) : undefined}
            totalRatingsCount={Number(product.reviews_count) || undefined}
            reviews={reviews}
          />
        </div>
      </div>

      <div className="pt-2 pb-20 lg:pb-0">
        <MoreFromSeller
          shopId={product.shop_id}
          sellerName={product.shop_name}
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
            {activeOriginal && activeOriginal > activePrice && (
              <span className="text-xs font-normal text-gray-400 line-through ml-2">
                ₹{activeOriginal.toLocaleString('en-IN')}
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddToCart?.(payload(1, selectedColorName(colorOptions), 'delivery'))}
          className="px-4 py-3 rounded-2xl border-2 border-[#059669] text-[#059669] text-xs font-extrabold hover:bg-emerald-50 transition"
        >
          Add to Cart
        </button>
        <button
          type="button"
          onClick={() => onBuyNow?.(payload(1, selectedColorName(colorOptions), 'delivery'))}
          className="px-5 py-3 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold shadow-lg shadow-emerald-200 transition"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}

function selectedColorName(colorOptions?: ColorOption[]): string {
  return colorOptions?.[0]?.name ?? 'Default';
}
