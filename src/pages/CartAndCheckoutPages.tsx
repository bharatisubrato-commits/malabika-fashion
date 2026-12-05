import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Minus, Plus, ShieldCheck, Smartphone, Trash2, Truck } from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatINR } from '../lib/api';
import type { Address } from '../types';

export function CartPage() {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, navigate, updateSeo, settings } = useStore();

  useEffect(() => {
    updateSeo('Your Shopping Bag | Malabika Fashion', 'Review your selected beauty, handbag, and wearable pieces before checkout.');
  }, [updateSeo]);

  const freeThreshold = Number(settings.free_shipping_threshold || 999);
  const standardFee = Number(settings.standard_shipping_fee || 79);
  const estimatedShipping = cartSubtotal >= freeThreshold || cartSubtotal === 0 ? 0 : standardFee;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-4xl font-medium text-[#14532D] pb-6 border-b border-[#E6DFC5]">
        Shopping Bag
      </h1>

      {cart.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#E6DFC5] mt-8">
          <p className="font-display text-2xl text-[#14532D]">Your bag is currently empty</p>
          <p className="text-sm text-[#15803D] mt-2">Explore our curated luxury essentials from Durgapur.</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 px-7 py-3 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors"
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 bg-white border border-[#E6DFC5] divide-y divide-[#E6DFC5]">
            {cart.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <div className="w-24 h-20 bg-[#FEF9E7] border border-[#E6DFC5] shrink-0 overflow-hidden">
                  <ProductVisual url={item.imageUrl} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.slug}`)}
                    className="text-base font-semibold text-[#14532D] hover:text-[#B91C1C] text-left"
                  >
                    {item.name}
                  </button>
                  <p className="text-xs text-[#15803D] mt-1">{item.variantLabel} · SKU {item.sku}</p>
                  <p className="text-sm font-medium text-[#14532D] mt-2 tabular-nums">{formatINR(item.unitPrice)} each</p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center border border-[#E6DFC5]">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                      className="w-9 h-9 flex items-center justify-center text-[#14532D]"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm tabular-nums text-[#14532D]">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                      className="w-9 h-9 flex items-center justify-center text-[#14532D]"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="w-24 text-right text-sm font-semibold tabular-nums text-[#14532D]">
                    {formatINR(item.unitPrice * item.quantity)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.variantId)}
                    aria-label="Remove item"
                    className="text-[#6B7280] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E6DFC5] p-6 space-y-5 h-fit">
            <h2 className="font-display text-2xl font-medium text-[#14532D] pb-3 border-b border-[#E6DFC5]">
              Order Summary
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#374151]">Subtotal</span>
                <span className="font-medium tabular-nums text-[#14532D]">{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#374151]">Estimated Shipping</span>
                <span className="font-medium tabular-nums text-[#14532D]">
                  {estimatedShipping === 0 ? 'Complimentary' : formatINR(estimatedShipping)}
                </span>
              </div>
            </div>
            <div className="pt-4 border-t border-[#E6DFC5] flex justify-between items-baseline">
              <span className="text-sm font-semibold text-[#14532D]">Estimated Total</span>
              <span className="text-xl font-semibold tabular-nums text-[#14532D]">{formatINR(cartSubtotal + estimatedShipping)}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 bg-[#B91C1C] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#14532D] transition-colors"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface CreatedOrderReceipt {
  orderNumber: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference: string;
  orderStatus: string;
  items: Array<{ name: string; sku: string; variantLabel: string; quantity: number; lineTotal: number }>;
}

export function CheckoutPage() {
  const { cart, cartSubtotal, clearCart, customerToken, customerUser, navigate, notify, updateSeo } = useStore();
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [fullName, setFullName] = useState(customerUser?.name || '');
  const [email, setEmail] = useState(customerUser?.email || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('Durgapur');
  const [state, setState] = useState('West Bengal');
  const [postalCode, setPostalCode] = useState('713217');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number; description: string } | null>(null);
  const [shippingInfo, setShippingInfo] = useState({ shippingFee: 0, taxRate: 12, estimatedDelivery: '2–4 Business Days' });
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Razorpay' | 'COD'>('UPI');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<CreatedOrderReceipt | null>(null);

  useEffect(() => {
    updateSeo('Secure Checkout | Malabika Fashion', 'Complete your order via UPI, Razorpay, or Cash on Delivery.');
  }, [updateSeo]);

  useEffect(() => {
    if (customerToken) {
      apiRequest<{ addresses: Address[] }>('/api/account/me', { token: customerToken })
        .then((res) => {
          setSavedAddresses(res.addresses);
          const def = res.addresses.find((a) => a.is_default) || res.addresses[0];
          if (def) {
            setFullName(def.full_name);
            setPhone(def.phone);
            setLine1(def.line1);
            setLine2(def.line2);
            setCity(def.city);
            setState(def.state);
            setPostalCode(def.postal_code);
          }
        })
        .catch(() => {});
    }
  }, [customerToken]);

  useEffect(() => {
    apiRequest<{ shippingFee: number; taxRate: number; estimatedDelivery: string }>('/api/shipping/calculate', {
      method: 'POST',
      body: { subtotal: cartSubtotal, postalCode },
    })
      .then(setShippingInfo)
      .catch(() => {});
  }, [cartSubtotal, postalCode]);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ coupon: { code: string; discountAmount: number; description: string } }>(
        '/api/coupons/validate',
        { method: 'POST', body: { code: couponInput.trim(), subtotal: cartSubtotal } }
      );
      setAppliedCoupon(res.coupon);
      notify(`Coupon ${res.coupon.code} applied`);
    } catch (err) {
      setAppliedCoupon(null);
      notify(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    }
  };

  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const taxableBase = Math.max(0, cartSubtotal - discount);
  const taxAmount = Math.round((taxableBase * shippingInfo.taxRate) / 100);
  const grandTotal = taxableBase + shippingInfo.shippingFee + taxAmount;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: CreatedOrderReceipt }>('/api/orders', {
        method: 'POST',
        token: customerToken,
        body: {
          customerName: fullName,
          customerEmail: email,
          customerPhone: phone,
          shippingAddress: {
            label: 'Delivery',
            fullName,
            phone,
            line1,
            line2,
            city,
            state,
            postalCode,
            country: 'India',
          },
          items: cart.map((c) => ({
            productId: c.productId,
            variantId: c.variantId,
            quantity: c.quantity,
          })),
          couponCode: appliedCoupon?.code || '',
          paymentMethod,
          paymentReference: paymentMethod === 'UPI' && upiId ? `UPI:${upiId}` : '',
        },
      });
      setReceipt(res.order);
      clearCart();
      notify(`Order ${res.order.orderNumber} confirmed`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E6DFC5] p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4 pb-6 border-b border-[#E6DFC5]">
            <CheckCircle2 className="w-8 h-8 text-[#15803D] shrink-0 mt-1" />
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Order Confirmed</p>
              <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#14532D] mt-1">
                Order #{receipt.orderNumber} Confirmed — Preparing Shipment
              </h1>
              <p className="text-sm text-[#374151] mt-2">
                A confirmation email has been logged for <span className="font-medium text-[#14532D]">{email}</span>.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#FEF3C7] text-sm">
            {receipt.items.map((item, i) => (
              <div key={i} className="py-3 flex justify-between gap-4">
                <div>
                  <p className="font-medium text-[#14532D]">{item.name}</p>
                  <p className="text-xs text-[#15803D]">{item.variantLabel} × {item.quantity}</p>
                </div>
                <p className="font-medium tabular-nums text-[#14532D]">{formatINR(item.lineTotal)}</p>
              </div>
            ))}
          </div>

          <div className="bg-[#FEF9E7] border border-[#E6DFC5] p-5 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-[#374151]">Subtotal</span><span className="tabular-nums">{formatINR(receipt.subtotal)}</span></div>
            {receipt.discountAmount > 0 && (
              <div className="flex justify-between text-[#15803D]"><span>Discount</span><span className="tabular-nums">-{formatINR(receipt.discountAmount)}</span></div>
            )}
            <div className="flex justify-between"><span className="text-[#374151]">Shipping</span><span className="tabular-nums">{receipt.shippingFee === 0 ? 'Complimentary' : formatINR(receipt.shippingFee)}</span></div>
            <div className="flex justify-between"><span className="text-[#374151]">GST</span><span className="tabular-nums">{formatINR(receipt.taxAmount)}</span></div>
            <div className="flex justify-between pt-2 border-t border-[#E6DFC5] font-semibold text-base text-[#14532D]">
              <span>Total ({receipt.paymentMethod})</span>
              <span className="tabular-nums">{formatINR(receipt.totalAmount)}</span>
            </div>
            <p className="text-xs text-[#15803D] pt-1 font-mono">Ref: {receipt.paymentReference} · Status: {receipt.paymentStatus}</p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/track-order?order=${encodeURIComponent(receipt.orderNumber)}`)}
              className="px-6 py-3 bg-[#14532D] text-[#FEF08A] text-xs font-medium hover:bg-[#B91C1C] hover:text-white transition-colors"
            >
              Track This Order
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-3 border border-[#14532D] text-[#14532D] text-xs font-medium hover:bg-[#FEF9E7]"
            >
              Print Receipt
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-3 text-xs font-medium text-[#374151] hover:text-[#B91C1C]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#14532D]">Your bag is empty</h1>
        <button type="button" onClick={() => navigate('/shop')} className="mt-6 px-6 py-3 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">
          Browse Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-4xl font-medium text-[#14532D] pb-6 border-b border-[#E6DFC5]">
        Checkout
      </h1>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-8">
          {savedAddresses.length > 0 && (
            <div className="bg-white border border-[#E6DFC5] p-6 space-y-3">
              <h2 className="text-sm font-semibold text-[#14532D]">Saved Delivery Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.full_name);
                      setPhone(addr.phone);
                      setLine1(addr.line1);
                      setLine2(addr.line2);
                      setCity(addr.city);
                      setState(addr.state);
                      setPostalCode(addr.postal_code);
                    }}
                    className="text-left p-3.5 border border-[#E6DFC5] hover:border-[#EAB308] text-xs space-y-1 bg-[#FEF9E7]"
                  >
                    <p className="font-semibold text-[#14532D]">{addr.label} · {addr.full_name}</p>
                    <p className="text-[#374151]">{addr.line1}, {addr.city} {addr.postal_code}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl font-medium text-[#14532D]">1. Contact & Shipping Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number (+91)" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
              <input type="text" required value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="PIN Code (e.g. 713217)" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm tabular-nums" />
            </div>
            <input type="text" required value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="House / Flat / Street Address" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
            <input type="text" value={line2} onChange={(e) => setLine2(e.target.value)} placeholder="Landmark / Apartment (Optional)" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
              <input type="text" required value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
            </div>
            <div className="flex items-center gap-2 text-xs text-[#15803D] pt-1">
              <Truck className="w-4 h-4 text-[#B91C1C]" />
              <span>Estimated Delivery: {shippingInfo.estimatedDelivery}</span>
            </div>
          </div>

          <div className="bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl font-medium text-[#14532D]">2. Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('UPI')}
                className={`p-4 border text-left space-y-1.5 transition-colors ${
                  paymentMethod === 'UPI' ? 'border-[#EAB308] bg-[#FEF9E7]' : 'border-[#E6DFC5]'
                }`}
              >
                <Smartphone className="w-4 h-4 text-[#B91C1C]" />
                <p className="text-sm font-semibold text-[#14532D]">Instant UPI</p>
                <p className="text-xs text-[#15803D]">GPay, PhonePe, Paytm</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('Razorpay')}
                className={`p-4 border text-left space-y-1.5 transition-colors ${
                  paymentMethod === 'Razorpay' ? 'border-[#EAB308] bg-[#FEF9E7]' : 'border-[#E6DFC5]'
                }`}
              >
                <CreditCard className="w-4 h-4 text-[#B91C1C]" />
                <p className="text-sm font-semibold text-[#14532D]">Razorpay Cards</p>
                <p className="text-xs text-[#15803D]">Credit, Debit, NetBanking</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`p-4 border text-left space-y-1.5 transition-colors ${
                  paymentMethod === 'COD' ? 'border-[#EAB308] bg-[#FEF9E7]' : 'border-[#E6DFC5]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#B91C1C]" />
                <p className="text-sm font-semibold text-[#14532D]">Cash on Delivery</p>
                <p className="text-xs text-[#15803D]">Pay upon parcel arrival</p>
              </button>
            </div>

            {paymentMethod === 'UPI' && (
              <div className="p-4 bg-[#FEF9E7] border border-[#E6DFC5] space-y-2">
                <label htmlFor="upi-vpa" className="block text-xs font-medium text-[#14532D]">
                  Enter UPI ID (Optional for instant collect request)
                </label>
                <input
                  id="upi-vpa"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis / yourname@ybl"
                  className="w-full border border-[#E6DFC5] bg-white px-3.5 py-2 text-sm"
                />
              </div>
            )}

            {paymentMethod === 'COD' && (
              <p className="text-xs text-[#374151] bg-[#FEF9E7] p-3.5 border border-[#E6DFC5]">
                Cash or UPI on Delivery is verified via your registered mobile number {phone || 'entered above'}. Total payable on delivery: <strong className="tabular-nums text-[#14532D]">{formatINR(grandTotal)}</strong>.
              </p>
            )}
          </div>
        </div>

        {/* Right: Order Summary & Coupon */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-medium text-[#14532D] pb-3 border-b border-[#E6DFC5]">
              Summary ({cart.reduce((a, b) => a + b.quantity, 0)} items)
            </h2>

            <div className="divide-y divide-[#FEF3C7] max-h-64 overflow-y-auto">
              {cart.map((item) => (
                <div key={`${item.productId}-${item.variantId}`} className="py-3 flex justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-[#14532D]">{item.name}</p>
                    <p className="text-xs text-[#15803D]">{item.variantLabel} × {item.quantity}</p>
                  </div>
                  <p className="font-medium tabular-nums text-[#14532D]">{formatINR(item.unitPrice * item.quantity)}</p>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="pt-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. WELCOME10)"
                  className="flex-1 border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="px-4 py-2 border border-[#14532D] text-[#14532D] text-xs font-medium hover:bg-[#14532D] hover:text-[#FEF08A] transition-colors"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-[#15803D] mt-1.5 font-medium">
                  Applied {appliedCoupon.code}: {appliedCoupon.description}
                </p>
              )}
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#E6DFC5] text-sm">
              <div className="flex justify-between"><span className="text-[#374151]">Subtotal</span><span className="tabular-nums text-[#14532D]">{formatINR(cartSubtotal)}</span></div>
              {discount > 0 && (
                <div className="flex justify-between text-[#15803D]"><span>Coupon Discount</span><span className="tabular-nums">-{formatINR(discount)}</span></div>
              )}
              <div className="flex justify-between"><span className="text-[#374151]">Shipping</span><span className="tabular-nums text-[#14532D]">{shippingInfo.shippingFee === 0 ? 'Complimentary' : formatINR(shippingInfo.shippingFee)}</span></div>
              <div className="flex justify-between"><span className="text-[#374151]">GST ({shippingInfo.taxRate}%)</span><span className="tabular-nums text-[#14532D]">{formatINR(taxAmount)}</span></div>
            </div>

            <div className="pt-4 border-t border-[#E6DFC5] flex justify-between items-baseline">
              <span className="text-sm font-semibold text-[#14532D]">Total Payable</span>
              <span className="text-2xl font-semibold tabular-nums text-[#14532D]">{formatINR(grandTotal)}</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#B91C1C] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#14532D] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Confirming Order...' : `Place Order · ${formatINR(grandTotal)}`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
