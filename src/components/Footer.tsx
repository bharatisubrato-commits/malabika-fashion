import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';

export function Footer() {
  const { navigate, categories, settings, notify } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: { email },
      });
      notify(res.message);
      setEmail('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to subscribe', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const parentCategories = categories.filter((c) => c.parent_id === null);

  return (
    <footer className="bg-[#14532D] text-[#ECFDF5] border-t-4 border-[#EAB308] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand & Newsletter */}
        <div className="md:col-span-5 space-y-5">
          <div>
            <p className="font-display text-3xl font-semibold text-[#FACC15] tracking-tight">Malabika Fashion</p>
            <p className="text-sm text-[#DCFCE7] mt-2 max-w-md leading-relaxed">
              {settings.store_tagline || 'Curated botanical hair care, sculpted women’s handbags, and smart lifestyle wearables.'}
            </p>
            <p className="text-xs text-[#BBF7D0] mt-3">
              {settings.store_address || '14 Junction Mall Promenade, City Centre, Durgapur, West Bengal 713217, India'}
            </p>
          </div>

          <form onSubmit={handleNewsletter} className="pt-2 max-w-md">
            <label htmlFor="footer-newsletter" className="block text-xs font-medium text-[#FEF08A] mb-2">
              Join the Private List for 10% off your first order (Code: WELCOME10)
            </label>
            <div className="flex">
              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="flex-1 bg-[#052E16] border border-[#15803D] px-3.5 py-2.5 text-sm text-[#FFFDF5] placeholder:text-[#86EFAC]/70 focus:outline-none focus:border-[#FACC15]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold hover:bg-[#DC2626] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </div>
          </form>
        </div>

        {/* Collections */}
        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider uppercase text-[#FACC15]">Collections</h3>
          <ul className="space-y-2 text-sm text-[#DCFCE7]">
            <li>
              <button type="button" onClick={() => navigate('/shop')} className="hover:text-[#FEF08A] transition-colors">
                Shop All
              </button>
            </li>
            {parentCategories.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/category/${cat.slug}`)}
                  className="hover:text-[#FEF08A] transition-colors text-left"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Client Care */}
        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider uppercase text-[#FACC15]">Client Care</h3>
          <ul className="space-y-2 text-sm text-[#DCFCE7]">
            <li><button type="button" onClick={() => navigate('/track-order')} className="hover:text-[#FEF08A] transition-colors">Track Order</button></li>
            <li><button type="button" onClick={() => navigate('/account')} className="hover:text-[#FEF08A] transition-colors">My Account</button></li>
            <li><button type="button" onClick={() => navigate('/faq')} className="hover:text-[#FEF08A] transition-colors">FAQ</button></li>
            <li><button type="button" onClick={() => navigate('/contact')} className="hover:text-[#FEF08A] transition-colors">Contact Concierge</button></li>
            <li><button type="button" onClick={() => navigate('/about')} className="hover:text-[#FEF08A] transition-colors">About Malabika</button></li>
          </ul>
        </div>

        {/* Policies & Studio */}
        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-semibold tracking-wider uppercase text-[#FACC15]">Policies & Portal</h3>
          <ul className="space-y-2 text-sm text-[#DCFCE7]">
            <li><button type="button" onClick={() => navigate('/shipping-policy')} className="hover:text-[#FEF08A] transition-colors">Shipping Policy</button></li>
            <li><button type="button" onClick={() => navigate('/return-refund-policy')} className="hover:text-[#FEF08A] transition-colors">Return & Refund Policy</button></li>
            <li><button type="button" onClick={() => navigate('/privacy-policy')} className="hover:text-[#FEF08A] transition-colors">Privacy Policy</button></li>
            <li><button type="button" onClick={() => navigate('/terms')} className="hover:text-[#FEF08A] transition-colors">Terms of Service</button></li>
            <li className="pt-2">
              <button type="button" onClick={() => navigate('/admin')} className="text-[#FDE047] hover:text-white transition-colors text-xs font-semibold">
                Admin Management Console →
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#166534] bg-[#052E16]/40 py-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#BBF7D0]">
          <p>© {new Date().getFullYear()} Malabika Fashion · Durgapur, West Bengal 713217. All rights reserved.</p>
          <p className="tabular-nums text-[#FEF08A]">UPI · Razorpay · Cash on Delivery across India</p>
        </div>
      </div>
    </footer>
  );
}
