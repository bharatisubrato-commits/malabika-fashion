import React, { useEffect, useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import type { BlogPost } from '../types';

export function AboutPage() {
  const { settings, navigate, updateSeo } = useStore();

  useEffect(() => {
    updateSeo('About Malabika Fashion | Durgapur Luxury Boutique', 'Learn about Malabika Fashion in City Centre, Durgapur, West Bengal.');
  }, [updateSeo]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Our Atelier</p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#14532D] leading-tight">
          Curating Effortless Elegance from Durgapur to All of India
        </h1>
        <p className="text-base text-[#374151] leading-relaxed max-w-3xl">
          Founded at {settings.store_address || '14 Junction Mall Promenade, City Centre, Durgapur, West Bengal 713217'}, Malabika Fashion
          was created for women aged 18–50 who expect genuine efficacy in hair and skin rituals, architectural poise in their
          everyday handbags, and discreet intelligence on their wrists.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6DFC5] p-6 space-y-2">
          <p className="font-mono text-xs text-[#B91C1C]">01</p>
          <h2 className="font-display text-2xl text-[#14532D]">Authentic Sourcing</h2>
          <p className="text-sm text-[#374151] leading-relaxed">
            Every L’Oréal Professional kit, Lavie handbag, and botanical elixir is sourced directly from authorized brand houses and verified ateliers.
          </p>
        </div>
        <div className="bg-white border border-[#E6DFC5] p-6 space-y-2">
          <p className="font-mono text-xs text-[#B91C1C]">02</p>
          <h2 className="font-display text-2xl text-[#14532D]">Honest Pricing in INR</h2>
          <p className="text-sm text-[#374151] leading-relaxed">
            Transparent Indian Rupee pricing with complimentary shipping above ₹999, GST invoicing, and zero hidden checkout fees.
          </p>
        </div>
        <div className="bg-white border border-[#E6DFC5] p-6 space-y-2">
          <p className="font-mono text-xs text-[#B91C1C]">03</p>
          <h2 className="font-display text-2xl text-[#14532D]">Durgapur Hospitality</h2>
          <p className="text-sm text-[#374151] leading-relaxed">
            Same-day dispatch across Durgapur (PIN 7132xx) and rapid insured air delivery across Kolkata, Delhi, Mumbai, Bengaluru, and beyond.
          </p>
        </div>
      </div>

      <button type="button" onClick={() => navigate('/shop')} className="px-7 py-3.5 bg-[#14532D] text-white text-xs font-medium uppercase tracking-wider">
        Explore Our Collection
      </button>
    </div>
  );
}

export function ContactPage() {
  const { settings, notify, updateSeo } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    updateSeo('Contact Concierge | Malabika Fashion', 'Reach our Durgapur boutique team for styling, order assistance, or corporate gifting.');
  }, [updateSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: { name, email, subject, message },
      });
      notify(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Client Concierge</p>
        <h1 className="font-display text-4xl font-medium text-[#14532D]">Speak With Our Atelier</h1>
        <p className="text-sm text-[#374151] leading-relaxed">
          Whether selecting a shade, tracking a gift parcel, or arranging bulk festive hampers, our Durgapur specialists respond within 24 hours.
        </p>

        <div className="space-y-4 pt-2 text-sm text-[#14532D]">
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#B91C1C] mt-1 shrink-0" />
            <span>{settings.store_address || '14 Junction Mall Promenade, City Centre, Durgapur, West Bengal 713217, India'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <span className="tabular-nums">{settings.store_phone || '+91 343 254 8810'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <span>{settings.store_email || 'concierge@malabikafashion.in'}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-[#E6DFC5] p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
        </div>
        <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
        <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How may we assist you?" className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm" />
        <button type="submit" disabled={sending} className="px-7 py-3 bg-[#14532D] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#B91C1C] transition-colors">
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

const FAQS = [
  {
    q: 'How fast is delivery in Durgapur and across India?',
    a: 'Orders placed before 2 PM to Durgapur PIN codes (7132xx) qualify for same-day or next-day courier dispatch. Deliveries to Kolkata, Delhi, Mumbai, Bengaluru, and rest of India arrive within 2–4 business days.',
  },
  {
    q: 'Do you offer Cash on Delivery (COD) and UPI?',
    a: 'Yes. You can complete checkout seamlessly via Instant UPI (GPay, PhonePe, Paytm), Razorpay cards/netbanking, or Cash on Delivery across serviceable Indian PIN codes.',
  },
  {
    q: 'Are your L’Oréal and Lavie collections 100% authentic?',
    a: 'Every product at Malabika Fashion is sourced directly from authorized brand distributors with verifiable batch numbers and manufacturer warranties.',
  },
  {
    q: 'What is your Return & Refund policy?',
    a: 'Unused, sealed beauty items and unworn handbags with original tags can be returned within 7 days of delivery. Refunds are credited to your original UPI/card account within 3–5 business days.',
  },
];

export function FaqPage() {
  const { updateSeo } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    updateSeo('Frequently Asked Questions | Malabika Fashion', 'Shipping, payment, authenticity, and return answers for Malabika Fashion clients.', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }, [updateSeo]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Client Guide</p>
        <h1 className="font-display text-4xl font-medium text-[#14532D] mt-1">Frequently Asked Questions</h1>
      </div>

      <div className="bg-white border border-[#E6DFC5] divide-y divide-[#E6DFC5]">
        {FAQS.map((item, idx) => (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full p-6 text-left flex items-center justify-between gap-4"
            >
              <span className="text-base font-medium text-[#14532D]">{item.q}</span>
              <ChevronDown className={`w-4 h-4 text-[#15803D] transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === idx && <p className="px-6 pb-6 text-sm text-[#374151] leading-relaxed">{item.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlogPage({ slug }: { slug?: string }) {
  const { blogPosts, navigate, updateSeo } = useStore();
  const [singlePost, setSinglePost] = useState<BlogPost | null>(null);

  useEffect(() => {
    if (slug) {
      apiRequest<{ post: BlogPost }>(`/api/blog/${slug}`)
        .then((res) => {
          setSinglePost(res.post);
          updateSeo(`${res.post.title} | Malabika Journal`, res.post.excerpt);
        })
        .catch(() => setSinglePost(null));
    } else {
      setSinglePost(null);
      updateSeo('The Malabika Journal | Beauty, Style & Wellness Notes', 'Editorial essays on botanical hair care, handbags, and mindful wearables.');
    }
  }, [slug, updateSeo]);

  if (slug && singlePost) {
    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <button type="button" onClick={() => navigate('/blog')} className="text-xs font-medium text-[#B91C1C] hover:underline">
          ← Back to Journal
        </button>
        <div className="flex items-center gap-2 text-xs text-[#15803D]">
          <span>{singlePost.category}</span>
          <span>·</span>
          <span>{singlePost.read_time}</span>
          <span>·</span>
          <span>{singlePost.author}</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#14532D] leading-tight">
          {singlePost.title}
        </h1>
        <p className="text-lg text-[#374151] leading-relaxed border-b border-[#E6DFC5] pb-6">{singlePost.excerpt}</p>
        <div className="space-y-4 text-base text-[#14532D] leading-relaxed whitespace-pre-line">
          {singlePost.content}
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Editorial</p>
        <h1 className="font-display text-4xl font-medium text-[#14532D] mt-1">The Malabika Journal</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {blogPosts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => navigate(`/blog/${post.slug}`)}
            className="text-left bg-white border border-[#E6DFC5] p-6 hover:border-[#14532D] transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-[#15803D]">
                <span>{post.category}</span>
                <span>·</span>
                <span>{post.read_time}</span>
              </div>
              <h2 className="font-display text-2xl font-medium text-[#14532D] mt-2 leading-snug">{post.title}</h2>
              <p className="text-sm text-[#374151] mt-3 leading-relaxed">{post.excerpt}</p>
            </div>
            <p className="text-xs font-medium text-[#B91C1C] mt-6">Read Essay →</p>
          </button>
        ))}
      </div>
    </div>
  );
}

const POLICIES: Record<string, { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }> = {
  'privacy-policy': {
    title: 'Privacy Policy',
    subtitle: 'How Malabika Fashion protects your personal and payment data.',
    sections: [
      { heading: 'Information We Collect', body: 'We collect only the name, email, phone number, and delivery address necessary to fulfill your orders, provide order tracking, and personalize your account.' },
      { heading: 'Security & Encryption', body: 'All credentials are protected using salted cryptographic hashing. Payment transactions over UPI and Razorpay are processed over encrypted HTTPS channels.' },
      { heading: 'Contact for Privacy Requests', body: 'You may request export or deletion of your account data anytime by writing to concierge@malabikafashion.in.' },
    ],
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Conditions governing orders, pricing, and usage of Malabika Fashion.',
    sections: [
      { heading: 'Pricing & INR Billing', body: 'All prices are listed in Indian Rupees (INR) inclusive of applicable GST unless stated otherwise at checkout.' },
      { heading: 'Order Acceptance', body: 'An order confirmation is issued once inventory is verified at our Durgapur fulfillment atelier.' },
      { heading: 'Intellectual Property', body: 'All editorial copy, curation, and brand marks belong to Malabika Fashion, Durgapur, West Bengal.' },
    ],
  },
  'shipping-policy': {
    title: 'Shipping Policy',
    subtitle: 'Pan-India dispatch timelines and complimentary delivery thresholds.',
    sections: [
      { heading: 'Durgapur Express Delivery', body: 'Local orders in Durgapur (PIN 7132xx) ship same-day when placed before 2:00 PM IST. Shipping is ₹49 under ₹999 and complimentary above ₹999.' },
      { heading: 'Pan-India Air Courier', body: 'Standard shipping across India is ₹79 under ₹999 and free on all orders of ₹999 or more, arriving in 2–4 business days.' },
    ],
  },
  'return-refund-policy': {
    title: 'Return & Refund Policy',
    subtitle: '7-day transparent returns and rapid refund settlements.',
    sections: [
      { heading: 'Eligibility', body: 'Handbags and smart gadgets may be returned unused in original packaging within 7 days of delivery. Beauty and hair care products must remain factory-sealed for hygiene reasons.' },
      { heading: 'Refund Timeline', body: 'Once inspected at our Durgapur atelier, refunds for UPI and Razorpay orders are processed within 3–5 business days. COD orders are refunded via UPI or bank transfer.' },
    ],
  },
};

export function PolicyPage({ type }: { type: string }) {
  const { updateSeo } = useStore();
  const doc = POLICIES[type] || POLICIES.terms;

  useEffect(() => {
    updateSeo(`${doc.title} | Malabika Fashion`, doc.subtitle);
  }, [doc, updateSeo]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="pb-6 border-b border-[#E6DFC5]">
        <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Atelier Governance</p>
        <h1 className="font-display text-4xl font-medium text-[#14532D] mt-1">{doc.title}</h1>
        <p className="text-sm text-[#374151] mt-2">{doc.subtitle}</p>
      </div>
      <div className="space-y-6">
        {doc.sections.map((s) => (
          <section key={s.heading} className="bg-white border border-[#E6DFC5] p-6 space-y-2">
            <h2 className="font-display text-2xl font-medium text-[#14532D]">{s.heading}</h2>
            <p className="text-sm text-[#374151] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
