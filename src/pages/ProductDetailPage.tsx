import React, { useEffect, useState } from 'react';
import { Camera, Check, Heart, Minus, Plus, ShieldCheck, Star, Truck, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatINR } from '../lib/api';
import type { Product, Review } from '../types';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { navigate, addToCart, wishlistIds, toggleWishlist, customerUser, notify, updateSeo, refreshBootstrap } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  const [reviewAuthor, setReviewAuthor] = useState(customerUser?.name || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImage, setReviewImage] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setActiveImageIdx(0);
    setQuantity(1);
    apiRequest<{ product: Product; reviews: Review[]; relatedProducts: Product[] }>(`/api/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews);
        setRelated(res.relatedProducts);
        setSelectedVariantId(res.product.variants[0]?.id ?? null);

        updateSeo(
          res.product.seo_title || `${res.product.name} | Malabika Fashion`,
          res.product.seo_description || res.product.description.slice(0, 155),
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: res.product.name,
            sku: res.product.sku,
            description: res.product.description,
            brand: { '@type': 'Brand', name: 'Malabika Fashion' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: res.product.sale_price,
              availability: res.product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: window.location.href,
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: res.product.rating,
              reviewCount: Math.max(1, res.product.review_count),
            },
          }
        );
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug, updateSeo]);

  const handleReviewImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      notify('Please choose an image smaller than 1.2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReviewImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const res = await apiRequest<{ review: Review }>(`/api/products/${product.slug}/reviews`, {
        method: 'POST',
        body: {
          authorName: reviewAuthor,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
          imageUrl: reviewImage,
        },
      });
      setReviews((prev) => [res.review, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      setReviewImage('');
      if (reviewImage) refreshBootstrap();
      notify('Thank you — your review has been published.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to post review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 aspect-[4/3] bg-[#FEF9E7] animate-pulse" />
        <div className="lg:col-span-5 h-96 bg-[#FEF9E7] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#14532D]">Piece not found</h1>
        <p className="text-sm text-[#4B5563] mt-2">This item may have been archived or moved.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 bg-[#B91C1C] text-white text-xs font-semibold"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const effectivePrice = Math.max(1, product.sale_price + (activeVariant ? activeVariant.price_delta : 0));
  const discountPct =
    product.mrp > effectivePrice ? Math.round(((product.mrp - effectivePrice) / product.mrp) * 100) : 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const images =
    product.images.length > 0
      ? product.images
      : [{ id: 0, url: `studio://${product.slug}`, alt_text: product.name, variant_label: '', sort_order: 0 }];
  const activeImg = images[activeImageIdx] || images[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#15803D] flex items-center gap-2 mb-6">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#B91C1C]">Home</button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate(`/category/${product.category_slug || 'all'}`)}
          className="hover:text-[#B91C1C]"
        >
          {product.category_name}
        </button>
        <span>/</span>
        <span className="text-[#14532D] font-medium truncate">{product.name}</span>
      </nav>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery Left */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full bg-[#FEF9E7] border-2 border-[#E6DFC5] overflow-hidden">
            <ProductVisual url={activeImg.url} alt={activeImg.alt_text || product.name} />
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/3] border overflow-hidden transition-all ${
                    idx === activeImageIdx ? 'border-[#B91C1C] ring-2 ring-[#EAB308]' : 'border-[#E6DFC5] opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductVisual url={img.url} alt={img.alt_text || product.name} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Details Right */}
        <div className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-[#15803D]">
              <span className="font-mono tabular-nums font-medium">SKU: {product.sku}</span>
              <span className="flex items-center gap-1 text-[#14532D] font-semibold tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#EAB308] text-[#CA8A04]" />
                {product.rating.toFixed(1)} ({reviews.length} reviews)
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#14532D] mt-2 leading-tight">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-bold text-[#14532D]">{formatINR(effectivePrice)}</span>
              {product.mrp > effectivePrice && (
                <>
                  <span className="text-base text-[#78716C] line-through">{formatINR(product.mrp)}</span>
                  <span className="text-xs font-semibold text-[#B91C1C]">Save {discountPct}%</span>
                </>
              )}
            </div>
            <p className="text-xs text-[#4B5563] mt-1">Inclusive of all taxes · Free pan-India shipping above ₹999</p>
          </div>

          <p className="text-sm text-[#374151] leading-relaxed border-t border-[#FEF3C7] pt-5">
            {product.description}
          </p>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-[#14532D]">Select Edition / Variation</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const label = [v.size, v.color, v.model].filter(Boolean).join(' · ');
                  const active = v.id === selectedVariantId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3.5 py-2 text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[#14532D] border-[#14532D] text-[#FEF08A]'
                          : 'bg-[#FEF9E7] border-[#E6DFC5] text-[#14532D] hover:border-[#B91C1C]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Primary CTAs */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#14532D]">Quantity</span>
              <span className="text-[#15803D] flex items-center gap-1 font-semibold tabular-nums">
                <Check className="w-3.5 h-3.5" />
                In Stock ({product.stock} available)
              </span>
            </div>

            <div className="flex gap-3">
              <div className="flex items-center border border-[#E6DFC5] bg-[#FEF9E7]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-12 flex items-center justify-center text-[#14532D]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-12 flex items-center justify-center text-[#14532D]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => addToCart(product, selectedVariantId, quantity)}
                className="flex-1 h-12 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#14532D] transition-colors disabled:opacity-50"
              >
                Add to Bag
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`w-12 h-12 border flex items-center justify-center transition-colors ${
                  isWishlisted ? 'bg-[#14532D] border-[#14532D] text-[#FEF08A]' : 'border-[#E6DFC5] text-[#14532D] hover:border-[#B91C1C]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                addToCart(product, selectedVariantId, quantity);
                navigate('/checkout');
              }}
              className="w-full h-11 border-2 border-[#14532D] text-[#14532D] text-xs font-semibold uppercase tracking-wider hover:bg-[#14532D] hover:text-[#FEF08A] transition-colors"
            >
              Buy Now · Express Checkout
            </button>
          </div>

          <div className="pt-4 border-t border-[#FEF3C7] space-y-2.5 text-xs text-[#374151]">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>Dispatched from Durgapur, WB 713217 · UPI, Razorpay & Cash on Delivery</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#CA8A04] shrink-0" />
              <span>100% Authentic Product Guarantee · 7-Day Returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications & Reviews */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Specifications */}
        <div className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#14532D] pb-4 border-b border-[#E6DFC5]">
            Specifications
          </h2>
          <dl className="divide-y divide-[#FEF3C7] text-sm">
            {Object.entries(product.specifications).map(([key, val]) => (
              <div key={key} className="py-3 flex justify-between gap-4">
                <dt className="text-[#15803D] font-medium">{key.replace(/([A-Z])/g, ' $1').trim()}</dt>
                <dd className="text-[#14532D] font-semibold text-right">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Reviews & Form */}
        <div className="lg:col-span-7 bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-8">
          <div className="flex items-center justify-between pb-4 border-b border-[#E6DFC5]">
            <h2 className="font-display text-2xl font-semibold text-[#14532D]">Client Reviews ({reviews.length})</h2>
            <span className="text-sm font-bold text-[#B91C1C] tabular-nums">{product.rating.toFixed(1)} / 5.0</span>
          </div>

          <div className="space-y-5 divide-y divide-[#FEF3C7]">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#4B5563]">Be the first client to share your experience with this piece.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="pt-4 first:pt-0">
                  <div className="flex items-center justify-between text-xs text-[#15803D]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#14532D]">{rev.author_name}</span>
                      {rev.verified_purchase === 1 && (
                        <span className="text-[11px] font-medium text-[#15803D] flex items-center gap-0.5">
                          <Check className="w-3 h-3" />
                          Verified Order
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums">{rev.created_at.slice(0, 10)}</span>
                  </div>
                  <div className="flex items-center gap-1 my-1.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-[#EAB308] text-[#CA8A04]" />
                    ))}
                  </div>
                  <p className="text-sm font-semibold text-[#14532D]">{rev.title}</p>
                  <p className="text-sm text-[#374151] mt-1 leading-relaxed">{rev.comment}</p>
                  {rev.image_url && (
                    <button
                      type="button"
                      onClick={() => setPreviewImage(rev.image_url || null)}
                      className="mt-3 block w-40 aspect-[4/3] border border-[#E6DFC5] hover:border-[#B91C1C] bg-[#FEF9E7] overflow-hidden transition-colors"
                      aria-label={`View customer photo from ${rev.author_name}`}
                    >
                      <img
                        src={rev.image_url}
                        alt={`Customer photo by ${rev.author_name} holding ${product.name}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="pt-6 border-t border-[#E6DFC5] space-y-4">
            <h3 className="text-sm font-semibold text-[#14532D]">Share Your Review</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder="Your Full Name"
                className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
              />
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Refined</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Needs Improvement</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Headline (e.g. Effortless everyday elegance)"
              className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
            />
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Write your impression..."
              className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#E6DFC5] bg-[#FEF9E7] text-xs font-medium text-[#14532D] hover:border-[#B91C1C] cursor-pointer transition-colors">
                <Camera className="w-4 h-4 text-[#B91C1C]" />
                <span>{reviewImage ? 'Change Delivery Photo' : 'Attach Delivery Photo (optional)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleReviewImageChange}
                  className="sr-only"
                />
              </label>

              {reviewImage && (
                <div className="flex items-center gap-2">
                  <img
                    src={reviewImage}
                    alt="Selected review upload preview"
                    referrerPolicy="no-referrer"
                    className="w-12 h-10 object-cover border border-[#E6DFC5]"
                  />
                  <button
                    type="button"
                    onClick={() => setReviewImage('')}
                    className="text-xs text-[#B91C1C] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="px-6 py-2.5 bg-[#14532D] text-[#FEF08A] text-xs font-semibold hover:bg-[#B91C1C] hover:text-white transition-colors"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </div>

      {/* Customer Photo Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white border-2 border-[#EAB308] p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 w-8 h-8 bg-[#14532D] text-[#FEF08A] flex items-center justify-center hover:bg-[#B91C1C]"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImage}
              alt="Customer review delivery photo"
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain bg-[#FEF9E7]"
            />
          </div>
        </div>
      )}

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E6DFC5]">
          <h2 className="font-display text-3xl font-semibold text-[#14532D] mb-8">Complementary Pieces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
