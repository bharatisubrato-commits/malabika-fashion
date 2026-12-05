import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';
import { ProductVisual } from './ProductVisual';

export function CartDrawer() {
  const {
    cart,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    navigate,
    settings,
  } = useStore();

  if (!isCartOpen) return null;

  const freeThreshold = Number(settings.free_shipping_threshold || 999);
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const progressPct = Math.min(100, Math.round((cartSubtotal / freeThreshold) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#052E16]/45 backdrop-blur-[2px]"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      <aside
        aria-label="Shopping Bag"
        className="relative z-10 w-full max-w-md bg-[#FFFDF5] h-full flex flex-col border-l-2 border-[#EAB308] shadow-2xl"
      >
        <div className="px-6 py-5 border-b border-[#E6DFC5] flex items-center justify-between bg-[#14532D] text-[#FFFDF5]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#FACC15]" />
            <h2 className="font-display text-2xl font-semibold">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="w-9 h-9 flex items-center justify-center text-[#FEF08A] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Indicator */}
        <div className="px-6 py-3 bg-[#FEF9E7] border-b border-[#E6DFC5]">
          <p className="text-xs text-[#14532D] font-medium tabular-nums">
            {remainingForFree === 0
              ? 'Your order qualifies for complimentary pan-India express shipping.'
              : `Add ${formatINR(remainingForFree)} more to unlock complimentary shipping.`}
          </p>
          <div className="mt-2 h-1.5 w-full bg-[#FEF08A] overflow-hidden">
            <div
              className="h-full bg-[#15803D] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#E6DFC5]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-[#CA8A04] mb-3" />
              <p className="font-display text-xl text-[#14532D]">Your shopping bag is empty</p>
              <p className="text-sm text-[#4B5563] mt-1 max-w-xs">
                Explore botanical hair care, sculpted handbags, and smart wearables.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-3 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold hover:bg-[#14532D] transition-colors"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="py-4 flex gap-4">
                <div className="w-20 h-20 bg-[#FEF9E7] border border-[#E6DFC5] shrink-0 overflow-hidden">
                  <ProductVisual url={item.imageUrl} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCartOpen(false);
                          navigate(`/product/${item.slug}`);
                        }}
                        className="text-sm font-semibold text-[#14532D] text-left hover:text-[#B91C1C] line-clamp-1"
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#9CA3AF] hover:text-[#B91C1C] shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#15803D] mt-0.5">{item.variantLabel}</p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-[#E6DFC5] bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#14532D] hover:text-[#B91C1C]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#14532D] hover:text-[#B91C1C]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-[#14532D] tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E6DFC5] bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#4B5563]">Subtotal</span>
              <span className="text-lg font-bold text-[#14532D] tabular-nums">{formatINR(cartSubtotal)}</span>
            </div>
            <p className="text-xs text-[#6B7280]">Taxes & promo codes calculated at checkout.</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 px-4 border border-[#14532D] text-[#14532D] text-xs font-semibold hover:bg-[#FEF9E7] transition-colors"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold hover:bg-[#14532D] transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
