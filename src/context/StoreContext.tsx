import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { Banner, BlogPost, CartItem, Category, Product, Review, User } from '../types';

interface ToastMessage {
  id: number;
  text: string;
  type: 'info' | 'error';
}

interface StoreContextValue {
  path: string;
  navigate: (to: string) => void;
  categories: Category[];
  banners: Banner[];
  featuredProducts: Product[];
  featuredReviews: Review[];
  blogPosts: BlogPost[];
  settings: Record<string, string>;
  refreshBootstrap: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variantId?: number | null, quantity?: number) => void;
  updateCartQuantity: (productId: number, variantId: number | null, quantity: number) => void;
  removeFromCart: (productId: number, variantId: number | null) => void;
  clearCart: () => void;
  // Customer auth held strictly in React memory (never localStorage)
  customerToken: string | null;
  customerUser: User | null;
  setCustomerSession: (token: string | null, user: User | null) => void;
  // Admin auth held strictly in React memory
  adminToken: string | null;
  adminUser: User | null;
  setAdminSession: (token: string | null, user: User | null) => void;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;
  notify: (text: string, type?: 'info' | 'error') => void;
  updateSeo: (title: string, description: string, jsonLd?: Record<string, unknown> | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'malabika_fashion_cart_v1';
const WISHLIST_STORAGE_KEY = 'malabika_fashion_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [path, setPath] = useState<string>(() => window.location.pathname + window.location.search);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [featuredReviews, setFeaturedReviews] = useState<Review[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<User | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<User | null>(null);

  const [wishlistIds, setWishlistIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<{
        categories: Category[];
        banners: Banner[];
        featuredProducts: Product[];
        featuredReviews?: Review[];
        blogPosts: BlogPost[];
        settings: Record<string, string>;
      }>('/api/store/bootstrap');
      setCategories(data.categories);
      setBanners(data.banners);
      setFeaturedProducts(data.featuredProducts);
      setFeaturedReviews(data.featuredReviews || []);
      setBlogPosts(data.blogPosts);
      setSettings(data.settings);
    } catch {
      // Initial load error handled gracefully
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  useEffect(() => {
    if (!customerToken) {
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
      } catch {
        // Ignore
      }
    }
  }, [wishlistIds, customerToken]);

  useEffect(() => {
    const handlePop = () => {
      setPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setPath(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setCustomerSession = useCallback((token: string | null, user: User | null) => {
    setCustomerToken(token);
    setCustomerUser(user);
    if (token) {
      apiRequest<{ wishlist: Product[] }>('/api/account/me', { token })
        .then((res) => {
          setWishlistIds(res.wishlist.map((p) => p.id));
        })
        .catch(() => {});
    }
  }, []);

  const setAdminSession = useCallback((token: string | null, user: User | null) => {
    setAdminToken(token);
    setAdminUser(user);
  }, []);

  const addToCart = useCallback(
    (product: Product, variantId: number | null = null, quantity = 1) => {
      const selectedVariant =
        (variantId ? product.variants.find((v) => v.id === variantId) : product.variants[0]) || null;
      const effectiveVariantId = selectedVariant ? selectedVariant.id : null;
      const variantLabel = selectedVariant
        ? [selectedVariant.size, selectedVariant.color, selectedVariant.model].filter(Boolean).join(' · ')
        : 'Standard';
      const unitPrice = Math.max(1, product.sale_price + (selectedVariant ? selectedVariant.price_delta : 0));
      const imageUrl = product.images[0]?.url || `studio://${product.slug}`;

      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.productId === product.id && item.variantId === effectiveVariantId
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: Math.min(20, updated[existingIndex].quantity + quantity),
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            slug: product.slug,
            imageUrl,
            variantId: effectiveVariantId,
            variantLabel,
            unitPrice,
            mrp: product.mrp,
            quantity,
          },
        ];
      });
      setIsCartOpen(true);
      notify(`Added ${product.name} to your bag`);
    },
    [notify]
  );

  const updateCartQuantity = useCallback((productId: number, variantId: number | null, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => !(item.productId === productId && item.variantId === variantId)));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: Math.min(20, quantity) }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: number, variantId: number | null) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.variantId === variantId)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const isSaved = wishlistIds.includes(productId);
      if (customerToken) {
        try {
          if (isSaved) {
            await apiRequest(`/api/account/wishlist/${productId}`, { method: 'DELETE', token: customerToken });
            setWishlistIds((prev) => prev.filter((id) => id !== productId));
            notify('Removed from wishlist');
          } else {
            await apiRequest(`/api/account/wishlist/${productId}`, { method: 'POST', token: customerToken });
            setWishlistIds((prev) => [...prev, productId]);
            notify('Saved to your wishlist');
          }
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Unable to update wishlist', 'error');
        }
      } else {
        setWishlistIds((prev) =>
          isSaved ? prev.filter((id) => id !== productId) : [...prev, productId]
        );
        notify(isSaved ? 'Removed from wishlist' : 'Saved to wishlist');
      }
    },
    [wishlistIds, customerToken, notify]
  );

  const updateSeo = useCallback((title: string, description: string, jsonLd: Record<string, unknown> | null = null) => {
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', description);

    const existingScript = document.getElementById('malabika-jsonld');
    if (existingScript) existingScript.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'malabika-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        path,
        navigate,
        categories,
        banners,
        featuredProducts,
        featuredReviews,
        blogPosts,
        settings,
        refreshBootstrap,
        cart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        customerToken,
        customerUser,
        setCustomerSession,
        adminToken,
        adminUser,
        setAdminSession,
        wishlistIds,
        toggleWishlist,
        notify,
        updateSeo,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto px-4 py-3 text-sm font-medium border shadow-lg transition-all ${
              t.type === 'error'
                ? 'bg-[#B91C1C] border-[#991B1B] text-[#FFFDF5]'
                : 'bg-[#14532D] border-[#EAB308] text-[#FEF9C3]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
