import React, { useState } from 'react';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Header() {
  const {
    path,
    navigate,
    categories,
    banners,
    cartCount,
    setIsCartOpen,
    customerUser,
    wishlistIds,
  } = useStore();

  const [promoDismissed, setPromoDismissed] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const promoBanner = banners.find((b) => b.placement === 'promo_bar');
  const topCategories = categories.filter((c) => c.parent_id === null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF5]/95 backdrop-blur-md border-b-2 border-[#EAB308]">
      {!promoDismissed && promoBanner && (
        <div className="bg-[#14532D] text-[#FEF08A] text-xs px-4 h-8 flex items-center justify-between">
          <div className="w-6 shrink-0" />
          <button
            type="button"
            onClick={() => navigate(promoBanner.cta_link || '/shop')}
            className="truncate text-center font-medium hover:text-white transition-colors"
          >
            {promoBanner.title}
          </button>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss announcement"
            className="w-6 h-6 flex items-center justify-center text-[#FEF08A]/80 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract with Shadow Store Product Visuals Backdrop */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden pointer-events-none select-none"
        >
          {/* Subtle ambient shadow tint */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#EAB308]/[0.06] via-transparent to-[#14532D]/[0.05]" />

          {/* Left-center shadow silhouette: Hair Serum Dropper & Shampoo Duo */}
          <svg
            viewBox="0 0 120 72"
            className="hidden sm:block absolute left-[18%] -top-1 h-[72px] w-auto opacity-[0.11]"
          >
            <g transform="translate(8,4)" fill="#14532D" opacity="0.28">
              <rect x="20" y="18" width="22" height="44" rx="4" />
              <rect x="25" y="11" width="12" height="7" rx="1.5" />
              <path d="M28 11 L31 3 L34 11 Z" />
              <rect x="52" y="24" width="26" height="38" rx="4" />
              <rect x="58" y="18" width="14" height="6" rx="1.5" />
            </g>
            <g fill="#14532D">
              <rect x="20" y="18" width="22" height="44" rx="4" />
              <rect x="25" y="11" width="12" height="7" rx="1.5" />
              <path d="M28 11 L31 3 L34 11 Z" />
              <rect x="52" y="24" width="26" height="38" rx="4" />
              <rect x="58" y="18" width="14" height="6" rx="1.5" />
            </g>
          </svg>

          {/* Center-left shadow silhouette: Structured Handbag & Monogram Tote */}
          <svg
            viewBox="0 0 140 72"
            className="absolute left-[40%] sm:left-[37%] -top-0.5 h-[70px] w-auto opacity-[0.10]"
          >
            <g transform="translate(6,4)" fill="#B91C1C" opacity="0.30">
              <path d="M24 24 C24 10, 48 10, 48 24" fill="none" stroke="#B91C1C" strokeWidth="3.5" />
              <rect x="14" y="23" width="44" height="36" rx="4" />
              <path d="M84 22 C84 9, 108 9, 108 22" fill="none" stroke="#B91C1C" strokeWidth="3.5" />
              <path d="M74 22 L118 22 L114 60 L78 60 Z" />
            </g>
            <g fill="#14532D">
              <path d="M24 24 C24 10, 48 10, 48 24" fill="none" stroke="#14532D" strokeWidth="3.5" />
              <rect x="14" y="23" width="44" height="36" rx="4" />
              <rect x="31" y="37" width="10" height="4" rx="1" fill="#EAB308" />
              <path d="M84 22 C84 9, 108 9, 108 22" fill="none" stroke="#14532D" strokeWidth="3.5" />
              <path d="M74 22 L118 22 L114 60 L78 60 Z" />
            </g>
          </svg>

          {/* Center-right shadow silhouette: Luxury Smartwatch */}
          <svg
            viewBox="0 0 90 72"
            className="hidden md:block absolute right-[30%] top-0 h-[66px] w-auto opacity-[0.11]"
          >
            <g transform="translate(5,4)" fill="#CA8A04" opacity="0.35">
              <rect x="33" y="4" width="22" height="14" rx="3" />
              <rect x="33" y="50" width="22" height="14" rx="3" />
              <rect x="26" y="16" width="36" height="36" rx="9" />
            </g>
            <g fill="#14532D">
              <rect x="33" y="4" width="22" height="14" rx="3" />
              <rect x="33" y="50" width="22" height="14" rx="3" />
              <rect x="26" y="16" width="36" height="36" rx="9" />
              <circle cx="44" cy="34" r="10" fill="#FFFDF5" opacity="0.35" />
            </g>
          </svg>

          {/* Right shadow silhouette: Botanical Soap & Precision Trimmer */}
          <svg
            viewBox="0 0 110 72"
            className="hidden lg:block absolute right-[13%] top-0 h-[68px] w-auto opacity-[0.10]"
          >
            <g transform="translate(5,4)" fill="#B91C1C" opacity="0.28">
              <rect x="14" y="22" width="28" height="38" rx="4" />
              <rect x="56" y="14" width="14" height="46" rx="7" />
              <path d="M58 14 L63 5 L68 14 Z" />
            </g>
            <g fill="#14532D">
              <rect x="14" y="22" width="28" height="38" rx="4" />
              <rect x="56" y="14" width="14" height="46" rx="7" />
              <path d="M58 14 L63 5 L68 14 Z" />
            </g>
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8 relative z-10">
          {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-10 h-10 flex items-center justify-center text-[#14532D]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-2xl font-bold tracking-tight text-[#B91C1C] whitespace-nowrap shrink-0"
          >
            Malabika Fashion
          </button>
        </div>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#14532D]">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className={`hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 ${
              path === '/shop' ? 'text-[#B91C1C] underline underline-offset-4 decoration-[#EAB308] decoration-2' : ''
            }`}
          >
            Shop All
          </button>

          <div
            className="relative"
            onMouseEnter={() => setCatOpen(true)}
            onMouseLeave={() => setCatOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCatOpen(!catOpen)}
              className="flex items-center gap-1 hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              Categories
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {catOpen && (
              <div className="absolute left-0 top-full w-72 bg-[#FFFDF5] border border-[#EAB308] shadow-lg p-3 z-50">
                <div className="flex flex-col divide-y divide-[#F3E8C8]">
                  {topCategories.map((cat) => {
                    const subs = categories.filter((s) => s.parent_id === cat.id);
                    return (
                      <div key={cat.id} className="py-2 first:pt-1 last:pb-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCatOpen(false);
                            navigate(`/category/${cat.slug}`);
                          }}
                          className="w-full text-left text-sm font-semibold text-[#14532D] hover:text-[#B91C1C]"
                        >
                          {cat.name}
                        </button>
                        {subs.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                            {subs.map((sub) => (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  setCatOpen(false);
                                  navigate(`/category/${sub.slug}`);
                                }}
                                className="text-xs text-[#15803D] hover:text-[#B91C1C]"
                              >
                                {sub.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/blog')}
            className={`hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 ${
              path.startsWith('/blog') ? 'text-[#B91C1C] underline underline-offset-4 decoration-[#EAB308] decoration-2' : ''
            }`}
          >
            Journal
          </button>

          <button
            type="button"
            onClick={() => navigate('/track-order')}
            className={`hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 ${
              path === '/track-order' ? 'text-[#B91C1C] underline underline-offset-4 decoration-[#EAB308] decoration-2' : ''
            }`}
          >
            Track Order
          </button>

          <button
            type="button"
            onClick={() => navigate('/about')}
            className={`hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 ${
              path === '/about' ? 'text-[#B91C1C] underline underline-offset-4 decoration-[#EAB308] decoration-2' : ''
            }`}
          >
            Atelier
          </button>
        </nav>

        {/* Zone 3: Action Cluster */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Search products"
            className="w-10 h-10 flex items-center justify-center text-[#14532D] hover:bg-[#FEF3C7] transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label="Wishlist"
            className="hidden sm:flex w-10 h-10 items-center justify-center text-[#14532D] hover:bg-[#FEF3C7] transition-colors relative"
          >
            <Heart className="w-4 h-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1.5 right-1.5 text-[10px] font-mono tabular-nums text-[#B91C1C] font-bold">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate(customerUser ? '/account' : '/login')}
            aria-label={customerUser ? 'My Account' : 'Sign In'}
            className="w-10 h-10 flex items-center justify-center text-[#14532D] hover:bg-[#FEF3C7] transition-colors"
          >
            <UserIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="h-10 px-4 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold flex items-center gap-2 hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#FEF08A]" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>
        </div>
      </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E6DFC5] bg-[#FEF9E7] px-4 py-3">
          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex items-center gap-3">
            <Search className="w-4 h-4 text-[#15803D] shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hair serum, Lavie totes, smartwatches, or SKU..."
              className="flex-1 text-sm bg-transparent py-1.5 text-[#14532D] placeholder:text-[#78716C] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#14532D] text-[#FEF08A] text-xs font-medium whitespace-nowrap shrink-0 hover:bg-[#B91C1C] hover:text-white transition-colors"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-2 text-[#14532D] hover:text-[#B91C1C]"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6DFC5] bg-[#FFFDF5] px-4 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search collection..."
              className="flex-1 bg-white border border-[#E6DFC5] px-3 py-2 text-sm text-[#14532D]"
            />
            <button type="submit" className="px-4 py-2 bg-[#14532D] text-[#FEF08A] text-xs font-medium">
              Go
            </button>
          </form>
          <div className="flex flex-col gap-2 pt-2 text-sm font-medium text-[#14532D]">
            <button type="button" onClick={() => { setMobileOpen(false); navigate('/shop'); }} className="py-2 text-left border-b border-[#E6DFC5]">Shop All</button>
            {topCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => { setMobileOpen(false); navigate(`/category/${cat.slug}`); }}
                className="py-1.5 text-left text-[#15803D] pl-2"
              >
                {cat.name}
              </button>
            ))}
            <button type="button" onClick={() => { setMobileOpen(false); navigate('/wishlist'); }} className="py-2 text-left border-t border-[#E6DFC5]">Wishlist ({wishlistIds.length})</button>
            <button type="button" onClick={() => { setMobileOpen(false); navigate('/track-order'); }} className="py-2 text-left">Track Order</button>
            <button type="button" onClick={() => { setMobileOpen(false); navigate('/blog'); }} className="py-2 text-left">Journal</button>
            <button type="button" onClick={() => { setMobileOpen(false); navigate('/about'); }} className="py-2 text-left">Atelier & About</button>
            <button type="button" onClick={() => { setMobileOpen(false); navigate('/admin'); }} className="py-2 text-left text-[#B91C1C] font-semibold">Admin Studio</button>
          </div>
        </div>
      )}
    </header>
  );
}
