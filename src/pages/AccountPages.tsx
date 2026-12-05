import React, { useEffect, useState } from 'react';
import { Check, LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatINR } from '../lib/api';
import type { Address, Order, Product, User } from '../types';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { navigate, setCustomerSession, notify, updateSeo } = useStore();
  const [activeMode, setActiveMode] = useState<'login' | 'register' | 'reset'>(mode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  useEffect(() => {
    updateSeo(
      activeMode === 'register' ? 'Create Account | Malabika Fashion' : 'Sign In | Malabika Fashion',
      'Access your Malabika Fashion orders, saved addresses, and private wishlist.'
    );
  }, [activeMode, updateSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (activeMode === 'register') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: { name, email, phone, password },
        });
        setCustomerSession(res.token, res.user);
        notify(`Welcome to Malabika Fashion, ${res.user.name}`);
        navigate('/account');
      } else if (activeMode === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        setCustomerSession(res.token, res.user);
        notify(`Welcome back, ${res.user.name}`);
        navigate('/account');
      } else {
        const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: { email, phone, newPassword: password },
        });
        notify(res.message);
        setActiveMode('login');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#E6DFC5] p-8 space-y-6">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Client Atelier</p>
          <h1 className="font-display text-3xl font-medium text-[#14532D] mt-1">
            {activeMode === 'register'
              ? 'Create Your Account'
              : activeMode === 'reset'
              ? 'Reset Password'
              : 'Welcome Back'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeMode === 'register' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
          />

          {(activeMode === 'register' || activeMode === 'reset') && (
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={activeMode === 'reset' ? 'Last 4+ digits of registered phone' : 'Mobile Number (+91)'}
              className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
            />
          )}

          <input
            type="password"
            required
            minLength={activeMode === 'login' ? 1 : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={activeMode === 'reset' ? 'New Password (min 8 chars)' : 'Password'}
            className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#B91C1C] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#14532D] transition-colors disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : activeMode === 'register'
              ? 'Create Account'
              : activeMode === 'reset'
              ? 'Update Password'
              : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E6DFC5] flex flex-col gap-2 text-xs text-center text-[#374151]">
          {activeMode === 'login' && (
            <>
              <button type="button" onClick={() => setActiveMode('register')} className="hover:text-[#B91C1C]">
                New to Malabika Fashion? <span className="font-semibold underline">Create an account</span>
              </button>
              <button type="button" onClick={() => setActiveMode('reset')} className="hover:text-[#B91C1C]">
                Forgot your password?
              </button>
            </>
          )}
          {activeMode !== 'login' && (
            <button type="button" onClick={() => setActiveMode('login')} className="hover:text-[#B91C1C]">
              Already have an account? <span className="font-semibold underline">Sign in</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AccountPage() {
  const { customerToken, customerUser, setCustomerSession, navigate, notify, updateSeo } = useStore();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'wishlist' | 'settings'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [profileName, setProfileName] = useState(customerUser?.name || '');
  const [profilePhone, setProfilePhone] = useState(customerUser?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // New Address Form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('Durgapur');
  const [addrState, setAddrState] = useState('West Bengal');
  const [addrPin, setAddrPin] = useState('713217');

  useEffect(() => {
    updateSeo('My Account | Malabika Fashion', 'Manage your Malabika Fashion profile, orders, addresses, and wishlist.');
  }, [updateSeo]);

  const loadAccount = () => {
    if (!customerToken) return;
    apiRequest<{ user: User; orders: Order[]; addresses: Address[]; wishlist: Product[] }>('/api/account/me', {
      token: customerToken,
    })
      .then((res) => {
        setOrders(res.orders);
        setAddresses(res.addresses);
        setWishlist(res.wishlist);
        setProfileName(res.user.name);
        setProfilePhone(res.user.phone || '');
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadAccount();
  }, [customerToken]);

  if (!customerToken || !customerUser) {
    return <AuthPage mode="login" />;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/api/account/profile', {
        method: 'PATCH',
        token: customerToken,
        body: {
          name: profileName,
          phone: profilePhone,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        },
      });
      setCustomerSession(customerToken, res.user);
      setCurrentPassword('');
      setNewPassword('');
      notify('Profile updated');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update profile', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/account/addresses', {
        method: 'POST',
        token: customerToken,
        body: {
          label: addrLabel,
          fullName: profileName || customerUser.name,
          phone: profilePhone || '9800000000',
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          postalCode: addrPin,
          isDefault: addresses.length === 0,
        },
      });
      setAddrLine1('');
      notify('Address saved');
      loadAccount();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiRequest(`/api/account/addresses/${id}`, { method: 'DELETE', token: customerToken });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      notify('Address removed');
    } catch {
      notify('Failed to remove address', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6DFC5]">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#B91C1C]">Client Profile</p>
          <h1 className="font-display text-4xl font-medium text-[#14532D] mt-1">{customerUser.name}</h1>
          <p className="text-xs text-[#15803D] mt-1">{customerUser.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCustomerSession(null, null);
            navigate('/');
            notify('Signed out safely');
          }}
          className="px-4 py-2 border border-[#E6DFC5] bg-white text-xs font-medium text-[#374151] hover:text-[#B91C1C] flex items-center gap-2 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 py-6 border-b border-[#E6DFC5] overflow-x-auto">
        {(['orders', 'addresses', 'wishlist', 'settings'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-xs font-medium border capitalize whitespace-nowrap shrink-0 ${
              tab === t ? 'bg-[#14532D] border-[#14532D] text-[#FEF08A]' : 'bg-white border-[#E6DFC5] text-[#374151] hover:border-[#EAB308]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white border border-[#E6DFC5] p-12 text-center">
                <Package className="w-8 h-8 text-[#6B7280] mx-auto mb-3" />
                <p className="font-display text-2xl text-[#14532D]">No orders placed yet</p>
                <button type="button" onClick={() => navigate('/shop')} className="mt-4 px-6 py-2.5 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">
                  Explore Store
                </button>
              </div>
            ) : (
              orders.map((ord) => (
                <div key={ord.id} className="bg-white border border-[#E6DFC5] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#FEF3C7]">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#14532D]">{ord.order_number}</p>
                      <p className="text-xs text-[#15803D]">{ord.created_at.slice(0, 10)} · {ord.payment_method}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium text-[#B91C1C]">{ord.order_status}</span>
                      <span className="text-sm font-semibold tabular-nums text-[#14532D]">{formatINR(ord.total_amount)}</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/track-order?order=${encodeURIComponent(ord.order_number)}`)}
                        className="text-xs font-medium underline text-[#14532D] hover:text-[#B91C1C]"
                      >
                        Track
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1 text-sm">
                    {ord.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-[#374151]">
                        <span>{item.product_name} ({item.variant_label}) × {item.quantity}</span>
                        <span className="tabular-nums">{formatINR(item.line_total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
              {addresses.map((addr) => (
                <div key={addr.id} className="bg-white border border-[#E6DFC5] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {addr.label}
                      </span>
                      <button type="button" onClick={() => handleDeleteAddress(addr.id)} className="text-[#6B7280] hover:text-[#B91C1C]">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-[#14532D] mt-2">{addr.full_name}</p>
                    <p className="text-xs text-[#374151] mt-1">{addr.line1}</p>
                    <p className="text-xs text-[#374151]">{addr.city}, {addr.state} {addr.postal_code}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAddress} className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 space-y-4">
              <h2 className="font-display text-2xl text-[#14532D] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#B91C1C]" /> Add New Address
              </h2>
              <input type="text" required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (Home / Office)" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-sm" />
              <input type="text" required value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} placeholder="Street Address" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input type="text" required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-sm" />
                <input type="text" required value={addrState} onChange={(e) => setAddrState(e.target.value)} placeholder="State" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-sm" />
                <input type="text" required value={addrPin} onChange={(e) => setAddrPin(e.target.value)} placeholder="PIN" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="w-full py-3 bg-[#14532D] text-[#FEF08A] text-xs font-medium hover:bg-[#B91C1C] hover:text-white transition-colors">
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist.length === 0 ? (
              <p className="text-sm text-[#15803D] col-span-full">Your saved wishlist is empty.</p>
            ) : (
              wishlist.map((p) => <ProductCard key={p.id} product={p} />)
            )}
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={handleSaveProfile} className="max-w-lg bg-white border border-[#E6DFC5] p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#14532D] flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-[#B91C1C]" /> Profile & Security
            </h2>
            <input type="text" required value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder="Full Name" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
            <input type="tel" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} placeholder="Phone Number" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
            <div className="pt-3 border-t border-[#E6DFC5] space-y-3">
              <p className="text-xs font-semibold text-[#374151]">Change Password (Optional)</p>
              <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current Password" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
              <input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password (min 8 chars)" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
            </div>
            <button type="submit" className="px-6 py-3 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">
              Save Changes
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function WishlistPage() {
  const { wishlistIds, navigate, updateSeo } = useStore();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    updateSeo('Wishlist | Malabika Fashion', 'Your curated wishlist of Malabika Fashion pieces.');
    apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => {
        setProducts(res.products.filter((p) => wishlistIds.includes(p.id)));
      })
      .catch(() => {});
  }, [wishlistIds, updateSeo]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-4xl font-medium text-[#14532D] pb-6 border-b border-[#E6DFC5]">
        Saved Wishlist
      </h1>
      {products.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#E6DFC5] mt-8">
          <p className="font-display text-2xl text-[#14532D]">No saved pieces yet</p>
          <button type="button" onClick={() => navigate('/shop')} className="mt-5 px-6 py-2.5 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">
            Discover Collection
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

const ORDER_STAGES = ['Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];

export function OrderTrackingPage({ initialOrder = '' }: { initialOrder?: string }) {
  const { updateSeo, notify } = useStore();
  const [orderNumber, setOrderNumber] = useState(initialOrder || 'MLBK-2026-1042');
  const [contact, setContact] = useState('nandini.sen@example.in');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    updateSeo('Track Order | Malabika Fashion', 'Track your Malabika Fashion parcel shipment status in real time.');
  }, [updateSeo]);

  const handleTrack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&contact=${encodeURIComponent(contact)}`
      );
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      notify(err instanceof Error ? err.message : 'Order not found', 'error');
    } finally {
      setLoading(false);
    }
  };

  const currentStageIdx = order ? ORDER_STAGES.indexOf(order.order_status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Shipment Concierge</p>
        <h1 className="font-display text-4xl font-medium text-[#14532D] mt-1">Track Your Order</h1>
        <p className="text-sm text-[#374151] mt-2">
          Enter your order number (e.g. sample <span className="font-mono text-[#14532D]">MLBK-2026-1042</span> with <span className="font-mono text-[#14532D]">nandini.sen@example.in</span>) to inspect live dispatch status.
        </p>
      </div>

      <form onSubmit={handleTrack} className="bg-white border border-[#E6DFC5] p-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (MLBK-2026-XXXX)"
          className="sm:col-span-5 border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm font-mono"
        />
        <input
          type="text"
          required
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Registered Email or Phone"
          className="sm:col-span-5 border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 bg-[#B91C1C] text-white text-xs font-medium py-2.5 hover:bg-[#14532D] transition-colors"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {order && (
        <div className="bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E6DFC5]">
            <div>
              <p className="font-mono text-base font-semibold text-[#14532D]">{order.order_number}</p>
              <p className="text-xs text-[#15803D] mt-0.5">Placed on {order.created_at.slice(0, 10)} · {order.payment_method}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-[#B91C1C]">{order.order_status}</p>
              <p className="text-sm font-semibold tabular-nums text-[#14532D]">{formatINR(order.total_amount)}</p>
            </div>
          </div>

          {currentStageIdx >= 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-2">
              {ORDER_STAGES.map((stage, i) => {
                const done = i <= currentStageIdx;
                return (
                  <div
                    key={stage}
                    className={`p-3 border text-xs ${
                      done ? 'border-[#EAB308] bg-[#FEF9E7] text-[#14532D] font-semibold' : 'border-[#E6DFC5] text-[#6B7280]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono">0{i + 1}</span>
                      {done && <Check className="w-3.5 h-3.5 text-[#15803D]" />}
                    </div>
                    {stage}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm font-medium text-[#991B1B]">Order Status: {order.order_status}</p>
          )}

          <p className="text-sm text-[#374151] bg-[#FEF9E7] border border-[#E6DFC5] p-4">
            {order.tracking_note}
          </p>

          <div className="divide-y divide-[#FEF3C7] text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="py-2.5 flex justify-between">
                <span className="text-[#14532D]">{item.product_name} ({item.variant_label}) × {item.quantity}</span>
                <span className="tabular-nums font-medium text-[#14532D]">{formatINR(item.line_total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
