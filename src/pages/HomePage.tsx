import { useEffect } from 'react';
import { ArrowRight, Check, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export function HomePage() {
  const { navigate, categories, banners, featuredProducts, featuredReviews, blogPosts, settings, updateSeo } = useStore();

  useEffect(() => {
    updateSeo(
      settings.seo_home_title || 'Malabika Fashion – Luxury Beauty, Handbags & Smart Wearables',
      settings.seo_home_description ||
        'Discover Malabika Fashion in Durgapur: curated botanical hair care, structured women’s handbags, and luxury smartwatches.',
      {
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: 'Malabika Fashion',
        url: window.location.origin,
        telephone: settings.store_phone || '+91 343 254 8810',
        address: {
          '@type': 'PostalAddress',
          streetAddress: '14 Junction Mall Promenade, City Centre',
          addressLocality: 'Durgapur',
          addressRegion: 'West Bengal',
          postalCode: '713217',
          addressCountry: 'IN',
        },
        priceRange: '₹249 - ₹3,499',
      }
    );
  }, [settings, updateSeo]);

  const heroBanner = banners.find((b) => b.placement === 'hero');
  const primaryCategories = categories.filter((c) => c.parent_id === null).slice(0, 4);

  return (
    <div>
      {/* 1. Split Editorial Storefront Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 border-2 border-[#EAB308] bg-white items-stretch">
          <div className="lg:col-span-5 p-8 sm:p-12 lg:p-14 flex flex-col justify-between gap-8 bg-[#FEF9E7]">
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#B91C1C]">
                Durgapur Atelier · Festive Edit
              </p>
              <h1
                className="font-display font-semibold text-[#14532D] leading-[1.06] tracking-tight"
                style={{ fontSize: 'clamp(2.4rem, 4.2vw, 3.75rem)', textWrap: 'balance' }}
              >
                {heroBanner?.title || 'Quiet Luxury for Every Ritual'}
              </h1>
              <p className="text-[15px] text-[#374151] leading-relaxed max-w-md">
                {heroBanner?.subtitle ||
                  'Botanical hair elixirs, sculpted handbags, and precision smart wearables curated for the modern Indian woman.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate(heroBanner?.cta_link || '/shop')}
                className="px-7 py-3.5 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold tracking-wide uppercase flex items-center gap-2.5 hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0"
              >
                {heroBanner?.cta_label || 'Explore Collection'}
                <ArrowRight className="w-4 h-4 text-[#FEF08A]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/category/womens-bags')}
                className="px-5 py-3.5 border-2 border-[#14532D] text-[#14532D] text-xs font-semibold hover:bg-[#14532D] hover:text-[#FEF08A] transition-colors whitespace-nowrap shrink-0"
              >
                Shop Handbags
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-[480px] bg-[#FEF3C7] overflow-hidden">
            <img
              src="/src/assets/images/hero_ikka_atelier_1796476818205.jpg"
              alt="Malabika Fashion signature handbag, herbal hair serum, and rose-gold smartwatch on travertine plinth"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>

        {/* 4-Column Trust Strip below hero split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-x border-b border-[#E6DFC5] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E6DFC5]">
          <div className="p-5">
            <p className="text-xs font-semibold text-[#15803D]">Durgapur Same-Day Dispatch</p>
            <p className="text-xs text-[#4B5563] mt-1">Express delivery across PIN 713217 & pan-India</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-[#B91C1C]">Complimentary Shipping</p>
            <p className="text-xs text-[#4B5563] mt-1">Free delivery on orders above ₹999</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-[#CA8A04]">Flexible Checkout</p>
            <p className="text-xs text-[#4B5563] mt-1">Instant UPI, Razorpay cards & Cash on Delivery</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-[#15803D]">7-Day Atelier Returns</p>
            <p className="text-xs text-[#4B5563] mt-1">Easy pickup & verified authenticity guarantee</p>
          </div>
        </div>
      </section>

      {/* 2. Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E6DFC5]">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-[#B91C1C]">Curated Signature Edit</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14532D] mt-1">
              Featured Essentials
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-semibold text-[#14532D] hover:text-[#B91C1C] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            View All 11 Products
            <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {featuredProducts.slice(0, 6).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Verified Client Photo Reviews (Customers holding delivered products) */}
      {featuredReviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E6DFC5]">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#B91C1C]">
                Delivered Orders · Real Client Photos
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14532D] mt-1">
                Unboxed &amp; Loved
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-sm font-semibold text-[#14532D] hover:text-[#B91C1C] flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Shop Client Favourites
              <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredReviews.slice(0, 4).map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-[#E6DFC5] hover:border-[#B91C1C] transition-colors flex flex-col justify-between"
              >
                {rev.image_url && (
                  <button
                    type="button"
                    onClick={() => rev.product_slug && navigate(`/product/${rev.product_slug}`)}
                    className="block w-full aspect-[4/3] bg-[#FEF9E7] border-b border-[#E6DFC5] overflow-hidden text-left"
                  >
                    <img
                      src={rev.image_url}
                      alt={`${rev.author_name} holding ${rev.product_name || 'Malabika Fashion order'}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
                    />
                  </button>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-[#EAB308] text-[#CA8A04]" />
                        ))}
                      </div>
                      {rev.verified_purchase === 1 && (
                        <span className="text-[11px] font-semibold text-[#15803D] flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Verified Order
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-semibold text-[#14532D] mt-2.5 leading-snug">{rev.title}</h3>
                    <p className="text-xs text-[#374151] mt-1.5 leading-relaxed line-clamp-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#FEF3C7] space-y-1">
                    <p className="text-xs font-semibold text-[#14532D]">{rev.author_name}</p>
                    {rev.product_name && rev.product_slug && (
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${rev.product_slug}`)}
                        className="w-full text-left text-xs font-medium text-[#B91C1C] hover:text-[#14532D] flex items-center justify-between gap-1.5"
                      >
                        <span className="truncate">{rev.product_name}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. Department Directory & Editorial Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#B91C1C]">The Malabika Philosophy</p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#14532D] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Crafted in Bengal, Curated for Everyday Grace
            </h2>
            <p className="text-sm text-[#374151] leading-relaxed">
              From our boutique promenade in City Centre, Durgapur, Malabika Fashion brings together botanical hair and skincare
              formulations, architectural Lavie handbags, and jewellery-inspired smartwatches — each vetted for longevity,
              sensory craft, and honest pricing in INR.
            </p>
            <div className="pt-2 flex gap-4">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="px-5 py-2.5 bg-[#14532D] text-[#FEF08A] text-xs font-semibold hover:bg-[#B91C1C] hover:text-white transition-colors"
              >
                Read Our Story
              </button>
              <button
                type="button"
                onClick={() => navigate('/blog')}
                className="px-5 py-2.5 text-xs font-semibold text-[#B91C1C] hover:text-[#14532D] underline underline-offset-4 decoration-[#EAB308]"
              >
                Beauty & Style Journal
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {primaryCategories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="text-left p-6 bg-white border border-[#E6DFC5] hover:border-[#B91C1C] hover:bg-[#FEF9E7]/40 transition-colors flex flex-col justify-between min-h-[156px] group"
              >
                <div className="flex items-center justify-between text-xs text-[#CA8A04] font-mono font-bold tabular-nums">
                  <span>0{idx + 1}</span>
                  <ArrowRight className="w-4 h-4 text-[#15803D] group-hover:text-[#B91C1C] transition-colors" />
                </div>
                <div className="mt-6">
                  <h3 className="font-display text-2xl font-semibold text-[#14532D]">{cat.name}</h3>
                  <p className="text-xs text-[#4B5563] mt-1 line-clamp-2">{cat.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Journal Preview */}
        {blogPosts.length > 0 && (
          <div className="mt-16 pt-12 border-t border-[#E6DFC5]">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase text-[#B91C1C]">The Journal</p>
                <h2 className="font-display text-3xl font-semibold text-[#14532D] mt-1">Rituals & Perspectives</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/blog')}
                className="text-xs font-semibold text-[#15803D] hover:text-[#B91C1C]"
              >
                All Articles →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {blogPosts.slice(0, 3).map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => navigate(`/blog/${post.slug}`)}
                  className="text-left bg-white border border-[#E6DFC5] p-6 hover:border-[#15803D] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#CA8A04] font-medium">
                      <span>{post.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.read_time}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#14532D] mt-2 leading-snug">
                      {post.title}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-2 line-clamp-3 leading-relaxed">{post.excerpt}</p>
                  </div>
                  <p className="text-xs font-semibold text-[#B91C1C] mt-5">Read Essay →</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
