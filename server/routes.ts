import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { db } from './db.ts';
import {
  type AuthedRequest,
  csrfHeaderGuard,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signToken,
  verifyEnvAdminPasscode,
  verifyPassword,
} from './auth.ts';

export const apiRouter = Router();
apiRouter.use(csrfHeaderGuard);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

interface ProductRow {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  subcategory: string;
  description: string;
  mrp: number;
  sale_price: number;
  stock: number;
  rating: number;
  review_count: number;
  is_featured: number;
  status: string;
  specifications_json: string;
  seo_title: string;
  seo_description: string;
  created_at: string;
}

function enrichProducts(rows: ProductRow[]) {
  if (rows.length === 0) return [];
  const getImages = db.prepare(
    'SELECT id, url, alt_text, variant_label, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC'
  );
  const getVariants = db.prepare(
    'SELECT id, size, color, model, sku_suffix, price_delta, stock FROM product_variants WHERE product_id = ? ORDER BY id ASC'
  );

  return rows.map((p) => {
    let specifications: Record<string, string> = {};
    try {
      specifications = JSON.parse(p.specifications_json || '{}');
    } catch {
      specifications = {};
    }
    return {
      ...p,
      is_featured: Boolean(p.is_featured),
      specifications,
      images: getImages.all(p.id),
      variants: getVariants.all(p.id),
    };
  });
}

function recalculateProductRating(productId: number): void {
  const stats = db
    .prepare(
      "SELECT COUNT(*) as cnt, COALESCE(AVG(rating), 4.7) as avg_rating FROM reviews WHERE product_id = ? AND status = 'approved'"
    )
    .get(productId) as { cnt: number; avg_rating: number };
  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
    Math.round(stats.avg_rating * 10) / 10,
    stats.cnt,
    productId
  );
}

// ==========================================
// PUBLIC STOREFRONT ENDPOINTS
// ==========================================

apiRouter.get('/store/bootstrap', (_req: Request, res: Response) => {
  const categories = db
    .prepare('SELECT * FROM categories ORDER BY display_order ASC, id ASC')
    .all();
  const banners = db
    .prepare('SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC, id ASC')
    .all();
  const featuredRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.status = 'active' AND p.is_featured = 1
       ORDER BY p.id ASC`
    )
    .all() as ProductRow[];
  const featuredReviews = db
    .prepare(
      `SELECT r.id, r.product_id, p.name as product_name, p.slug as product_slug,
              r.author_name, r.rating, r.title, r.comment, r.image_url, r.verified_purchase, r.created_at
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       WHERE r.status = 'approved' AND COALESCE(r.image_url, '') != ''
       ORDER BY r.id ASC
       LIMIT 4`
    )
    .all();
  const blogPosts = db
    .prepare('SELECT * FROM blog_posts ORDER BY published_at DESC LIMIT 6')
    .all();
  const settings = getSettingsMap();

  res.json({
    categories,
    banners,
    featuredProducts: enrichProducts(featuredRows),
    featuredReviews,
    blogPosts,
    settings,
  });
});

apiRouter.get('/products', (req: Request, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || 0);
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
  const includeAll = req.query.includeAll === 'true';

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!includeAll) {
    conditions.push("p.status = 'active'");
  }

  if (category && category !== 'all') {
    conditions.push('(c.slug = ? OR LOWER(p.subcategory) = LOWER(?) OR c.parent_id = (SELECT id FROM categories WHERE slug = ? LIMIT 1))');
    params.push(category, category.replace(/-/g, ' '), category);
  }

  if (search) {
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR c.name LIKE ? OR p.subcategory LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like, like);
  }

  if (Number.isFinite(minPrice) && minPrice > 0) {
    conditions.push('p.sale_price >= ?');
    params.push(minPrice);
  }
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    conditions.push('p.sale_price <= ?');
    params.push(maxPrice);
  }

  let orderBy = 'p.is_featured DESC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.sale_price ASC';
  else if (sort === 'price_desc') orderBy = 'p.sale_price DESC';
  else if (sort === 'popularity') orderBy = 'p.rating DESC, p.review_count DESC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}
       ORDER BY ${orderBy}`
    )
    .all(...params) as ProductRow[];

  res.json({ products: enrichProducts(rows) });
});

apiRouter.get('/products/:slug', (req: Request, res: Response) => {
  const { slug } = req.params;
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ? OR p.sku = ?
       LIMIT 1`
    )
    .get(slug, slug) as ProductRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const [product] = enrichProducts([row]);
  const reviews = db
    .prepare(
      "SELECT id, author_name, rating, title, comment, image_url, verified_purchase, created_at FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC"
    )
    .all(row.id);

  const relatedRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id != ? AND p.status = 'active'
       ORDER BY (CASE WHEN p.category_id = ? THEN 0 ELSE 1 END), p.rating DESC
       LIMIT 4`
    )
    .all(row.id, row.category_id) as ProductRow[];

  res.json({
    product,
    reviews,
    relatedProducts: enrichProducts(relatedRows),
  });
});

const reviewSchema = z.object({
  authorName: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(5).max(1000),
  imageUrl: z
    .string()
    .trim()
    .max(2000000)
    .refine(
      (val) => val === '' || val.startsWith('/src/assets/') || val.startsWith('data:image/'),
      'Invalid review image format'
    )
    .optional()
    .default(''),
});

apiRouter.post('/products/:slug/reviews', optionalAuth, (req: AuthedRequest, res: Response) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all review fields properly.' });
    return;
  }
  const prod = db.prepare('SELECT id FROM products WHERE slug = ?').get(req.params.slug) as { id: number } | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const result = db
    .prepare(
      "INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, image_url, status, verified_purchase) VALUES (?, ?, ?, ?, ?, ?, ?, 'approved', ?)"
    )
    .run(
      prod.id,
      req.auth?.userId || null,
      parsed.data.authorName,
      parsed.data.rating,
      parsed.data.title,
      parsed.data.comment,
      parsed.data.imageUrl,
      req.auth ? 1 : 0
    );

  recalculateProductRating(prod.id);
  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ review: created });
});

// Coupons & Shipping
apiRouter.post('/coupons/validate', (req: Request, res: Response) => {
  const schema = z.object({
    code: z.string().trim().min(2).max(40),
    subtotal: z.number().nonnegative(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon request' });
    return;
  }
  const code = parsed.data.code.toUpperCase();
  const coupon = db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1')
    .get(code) as
    | {
        id: number;
        code: string;
        description: string;
        discount_type: 'percent' | 'flat';
        discount_value: number;
        min_order_amount: number;
        max_discount: number;
      }
    | undefined;

  if (!coupon) {
    res.status(404).json({ error: 'Coupon code is invalid or expired.' });
    return;
  }

  if (parsed.data.subtotal < coupon.min_order_amount) {
    res.status(400).json({
      error: `Minimum order of ₹${coupon.min_order_amount} required for ${coupon.code}.`,
    });
    return;
  }

  let discountAmount =
    coupon.discount_type === 'percent'
      ? Math.round((parsed.data.subtotal * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount > 0) {
    discountAmount = Math.min(discountAmount, coupon.max_discount);
  }
  discountAmount = Math.min(discountAmount, parsed.data.subtotal);

  res.json({
    valid: true,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountAmount,
    },
  });
});

apiRouter.post('/shipping/calculate', (req: Request, res: Response) => {
  const schema = z.object({
    subtotal: z.number().nonnegative(),
    postalCode: z.string().trim().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid shipping parameters' });
    return;
  }

  const settings = getSettingsMap();
  const freeThreshold = Number(settings.free_shipping_threshold || 999);
  const standardFee = Number(settings.standard_shipping_fee || 79);
  const taxRate = Number(settings.gst_rate_percent || 12);
  const pin = parsed.data.postalCode || '';

  const isLocalDurgapur = pin.startsWith('7132');
  const shippingFee = parsed.data.subtotal >= freeThreshold || parsed.data.subtotal === 0 ? 0 : isLocalDurgapur ? 49 : standardFee;
  const estimatedDelivery = isLocalDurgapur ? 'Same-Day / Next-Day in Durgapur' : '2–4 Business Days Across India';

  res.json({
    shippingFee,
    freeThreshold,
    taxRate,
    estimatedDelivery,
  });
});

// Checkout & Order Creation
const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerEmail: z.string().trim().email().max(120),
  customerPhone: z.string().trim().min(8).max(20),
  shippingAddress: z.object({
    label: z.string().trim().default('Home'),
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(8).max(20),
    line1: z.string().trim().min(4).max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().min(5).max(12),
    country: z.string().trim().default('India'),
  }),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive().nullable().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  couponCode: z.string().trim().max(40).optional().default(''),
  paymentMethod: z.enum(['UPI', 'Razorpay', 'COD']),
  paymentReference: z.string().trim().max(120).optional().default(''),
});

apiRouter.post('/orders', optionalAuth, (req: AuthedRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please verify your shipping and payment details.' });
    return;
  }

  const data = parsed.data;
  const settings = getSettingsMap();
  const freeThreshold = Number(settings.free_shipping_threshold || 999);
  const standardFee = Number(settings.standard_shipping_fee || 79);
  const taxRate = Number(settings.gst_rate_percent || 12);

  try {
    const createdOrder = db.transaction(() => {
      let subtotal = 0;
      const lineItems: Array<{
        productId: number;
        name: string;
        sku: string;
        variantLabel: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const reqItem of data.items) {
        const product = db
          .prepare("SELECT id, sku, name, sale_price, stock FROM products WHERE id = ? AND status = 'active'")
          .get(reqItem.productId) as
          | { id: number; sku: string; name: string; sale_price: number; stock: number }
          | undefined;

        if (!product) {
          throw new Error('One or more selected products are no longer available.');
        }
        if (product.stock < reqItem.quantity) {
          throw new Error(`Insufficient stock for ${product.name}.`);
        }

        let unitPrice = product.sale_price;
        let variantLabel = 'Standard';

        if (reqItem.variantId) {
          const variant = db
            .prepare('SELECT id, size, color, model, price_delta FROM product_variants WHERE id = ? AND product_id = ?')
            .get(reqItem.variantId, product.id) as
            | { id: number; size: string; color: string; model: string; price_delta: number }
            | undefined;
          if (variant) {
            unitPrice = Math.max(1, product.sale_price + variant.price_delta);
            variantLabel = [variant.size, variant.color, variant.model].filter(Boolean).join(' · ');
          }
        }

        const lineTotal = unitPrice * reqItem.quantity;
        subtotal += lineTotal;
        lineItems.push({
          productId: product.id,
          name: product.name,
          sku: product.sku,
          variantLabel,
          unitPrice,
          quantity: reqItem.quantity,
          lineTotal,
        });

        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(reqItem.quantity, product.id);
      }

      let discountAmount = 0;
      let appliedCoupon = '';
      if (data.couponCode) {
        const coupon = db
          .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1')
          .get(data.couponCode.toUpperCase()) as
          | {
              id: number;
              code: string;
              discount_type: 'percent' | 'flat';
              discount_value: number;
              min_order_amount: number;
              max_discount: number;
            }
          | undefined;

        if (coupon && subtotal >= coupon.min_order_amount) {
          discountAmount =
            coupon.discount_type === 'percent'
              ? Math.round((subtotal * coupon.discount_value) / 100)
              : coupon.discount_value;
          if (coupon.max_discount > 0) {
            discountAmount = Math.min(discountAmount, coupon.max_discount);
          }
          discountAmount = Math.min(discountAmount, subtotal);
          appliedCoupon = coupon.code;
          db.prepare('UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?').run(coupon.id);
        }
      }

      const taxableBase = Math.max(0, subtotal - discountAmount);
      const isLocalDurgapur = data.shippingAddress.postalCode.startsWith('7132');
      const shippingFee = subtotal >= freeThreshold ? 0 : isLocalDurgapur ? 49 : standardFee;
      const taxAmount = Math.round((taxableBase * taxRate) / 100);
      const totalAmount = taxableBase + shippingFee + taxAmount;

      const countRow = db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as { cnt: number };
      const orderNumber = `MLBK-2026-${1044 + countRow.cnt}`;
      const paymentStatus = data.paymentMethod === 'COD' ? 'pending' : 'paid';
      const paymentRef =
        data.paymentReference ||
        (data.paymentMethod === 'COD'
          ? 'COD-VERIFY'
          : data.paymentMethod === 'UPI'
          ? `UPI-${Date.now().toString().slice(-8)}`
          : `pay_RZP${Date.now().toString().slice(-8)}`);

      const orderRes = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address_json, subtotal, discount_amount, shipping_fee, tax_amount,
            total_amount, coupon_code, payment_method, payment_status, payment_reference,
            order_status, tracking_note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`
        )
        .run(
          orderNumber,
          req.auth && req.auth.userId > 0 ? req.auth.userId : null,
          data.customerName,
          data.customerEmail.toLowerCase(),
          data.customerPhone,
          JSON.stringify(data.shippingAddress),
          subtotal,
          discountAmount,
          shippingFee,
          taxAmount,
          totalAmount,
          appliedCoupon,
          data.paymentMethod,
          paymentStatus,
          paymentRef,
          'Order confirmed — Preparing your luxury parcel at Malabika Fashion Durgapur Atelier.'
        );

      const orderId = orderRes.lastInsertRowid as number;
      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, sku, variant_label, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const item of lineItems) {
        insertItem.run(
          orderId,
          item.productId,
          item.name,
          item.sku,
          item.variantLabel,
          item.unitPrice,
          item.quantity,
          item.lineTotal
        );
      }

      db.prepare(
        'INSERT INTO email_logs (recipient_email, subject, body_summary, order_number) VALUES (?, ?, ?, ?)'
      ).run(
        data.customerEmail.toLowerCase(),
        `Order ${orderNumber} Confirmed — Malabika Fashion`,
        `Thank you ${data.customerName}. Total ₹${totalAmount.toLocaleString('en-IN')} via ${data.paymentMethod}.`,
        orderNumber
      );

      return {
        orderId,
        orderNumber,
        subtotal,
        discountAmount,
        shippingFee,
        taxAmount,
        totalAmount,
        paymentMethod: data.paymentMethod,
        paymentStatus,
        paymentReference: paymentRef,
        orderStatus: 'Confirmed',
        items: lineItems,
      };
    })();

    res.status(201).json({ order: createdOrder });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to process order.';
    res.status(400).json({ error: message });
  }
});

apiRouter.get('/orders/track', (req: Request, res: Response) => {
  const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';
  const contact = typeof req.query.contact === 'string' ? req.query.contact.trim().toLowerCase() : '';

  if (!orderNumber || !contact) {
    res.status(400).json({ error: 'Please provide both order number and email or phone.' });
    return;
  }

  const order = db
    .prepare(
      `SELECT id, order_number, customer_name, customer_email, customer_phone,
              shipping_address_json, subtotal, discount_amount, shipping_fee, tax_amount,
              total_amount, coupon_code, payment_method, payment_status, order_status,
              tracking_note, created_at, updated_at
       FROM orders
       WHERE UPPER(order_number) = ?
         AND (LOWER(customer_email) = ? OR REPLACE(customer_phone, ' ', '') LIKE ?)
       LIMIT 1`
    )
    .get(orderNumber, contact, `%${contact.replace(/\s+/g, '')}`) as Record<string, unknown> | undefined;

  if (!order) {
    res.status(404).json({ error: 'No matching order found. Please verify your order number and contact details.' });
    return;
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id as number);
  res.json({ order: { ...order, items } });
});

apiRouter.post('/newsletter', (req: Request, res: Response) => {
  const parsed = z.object({ email: z.string().trim().email().max(120) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
  db.prepare('INSERT INTO email_logs (recipient_email, subject, body_summary) VALUES (?, ?, ?)').run(
    email,
    'Welcome to the Malabika Fashion Private List',
    'Enjoy 10% off your first order with code WELCOME10.'
  );
  res.json({ subscribed: true, message: 'Thank you for joining the Malabika Fashion private list.' });
});

apiRouter.post('/contact', (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(120),
    subject: z.string().trim().min(3).max(150),
    message: z.string().trim().min(5).max(2000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all fields before sending.' });
    return;
  }
  db.prepare('INSERT INTO email_logs (recipient_email, subject, body_summary) VALUES (?, ?, ?)').run(
    parsed.data.email.toLowerCase(),
    `Concierge Inquiry: ${parsed.data.subject}`,
    `From ${parsed.data.name}: ${parsed.data.message.slice(0, 180)}`
  );
  res.json({ sent: true, message: 'Our Durgapur concierge team has received your message and will reply within 24 hours.' });
});

apiRouter.get('/blog', (_req: Request, res: Response) => {
  const posts = db.prepare('SELECT * FROM blog_posts ORDER BY published_at DESC').all();
  res.json({ posts });
});

apiRouter.get('/blog/:slug', (req: Request, res: Response) => {
  const post = db.prepare('SELECT * FROM blog_posts WHERE slug = ?').get(req.params.slug);
  if (!post) {
    res.status(404).json({ error: 'Article not found' });
    return;
  }
  res.json({ post });
});

// ==========================================
// CUSTOMER AUTHENTICATION & ACCOUNT ROUTES
// ==========================================

apiRouter.post('/auth/register', (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(120),
    phone: z.string().trim().min(8).max(20).optional().default(''),
    password: z.string().min(8).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid name, email, and password (min 8 characters).' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const hash = hashPassword(parsed.data.password);
  const result = db
    .prepare("INSERT INTO users (name, email, phone, password_hash, role, status) VALUES (?, ?, ?, ?, 'customer', 'active')")
    .run(parsed.data.name, email, parsed.data.phone, hash);

  const userId = result.lastInsertRowid as number;
  const user = { id: userId, name: parsed.data.name, email, phone: parsed.data.phone, role: 'customer' as const };
  const token = signToken({ userId, email, name: parsed.data.name, role: 'customer' });

  res.status(201).json({ token, user });
});

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const schema = z.object({
    email: z.string().trim().email().max(120),
    password: z.string().min(1).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const user = db
    .prepare('SELECT id, name, email, phone, password_hash, role, status FROM users WHERE email = ?')
    .get(email) as
    | {
        id: number;
        name: string;
        email: string;
        phone: string;
        password_hash: string;
        role: 'customer' | 'admin' | 'manager';
        status: string;
      }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (user.status !== 'active') {
    res.status(403).json({ error: 'This account is suspended. Please contact support.' });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email, name: user.name, role: user.role });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
});

apiRouter.post('/auth/reset-password', (req: Request, res: Response) => {
  const schema = z.object({
    email: z.string().trim().email().max(120),
    phone: z.string().trim().min(4).max(20),
    newPassword: z.string().min(8).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide your registered email, phone verification, and a new password (min 8 chars).' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const user = db
    .prepare("SELECT id, phone FROM users WHERE email = ? AND role = 'customer'")
    .get(email) as { id: number; phone: string } | undefined;

  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const cleanInputPhone = parsed.data.phone.replace(/\D/g, '');
  const cleanStoredPhone = (user.phone || '').replace(/\D/g, '');
  if (!cleanStoredPhone || !cleanStoredPhone.endsWith(cleanInputPhone.slice(-4))) {
    res.status(403).json({ error: 'Phone verification did not match our records.' });
    return;
  }

  const newHash = hashPassword(parsed.data.newPassword);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(newHash, user.id);
  res.json({ reset: true, message: 'Password updated securely. You may now sign in.' });
});

apiRouter.get('/account/me', requireAuth, (req: AuthedRequest, res: Response) => {
  const userId = req.auth!.userId;
  const user = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(userId);
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(userId);
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<Record<string, unknown>>;

  const getOrderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enrichedOrders = orders.map((o) => ({
    ...o,
    items: getOrderItems.all(o.id as number),
  }));

  const wishlistRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM wishlist_items w
       JOIN products p ON w.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`
    )
    .all(userId) as ProductRow[];

  res.json({
    user,
    addresses,
    orders: enrichedOrders,
    wishlist: enrichProducts(wishlistRows),
  });
});

apiRouter.patch('/account/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().max(20).optional().default(''),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(8).max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details' });
    return;
  }

  const userId = req.auth!.userId;
  if (parsed.data.newPassword) {
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as { password_hash: string };
    if (!parsed.data.currentPassword || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const newHash = hashPassword(parsed.data.newPassword);
    db.prepare("UPDATE users SET name = ?, phone = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.name,
      parsed.data.phone,
      newHash,
      userId
    );
  } else {
    db.prepare("UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.name,
      parsed.data.phone,
      userId
    );
  }

  const updated = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(userId);
  res.json({ user: updated });
});

apiRouter.post('/account/addresses', requireAuth, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    label: z.string().trim().min(1).max(40),
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(8).max(20),
    line1: z.string().trim().min(4).max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().min(5).max(12),
    isDefault: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all address fields.' });
    return;
  }
  const userId = req.auth!.userId;
  if (parsed.data.isDefault) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(userId);
  }
  const resInsert = db
    .prepare(
      `INSERT INTO addresses (user_id, label, full_name, phone, line1, line2, city, state, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'India', ?)`
    )
    .run(
      userId,
      parsed.data.label,
      parsed.data.fullName,
      parsed.data.phone,
      parsed.data.line1,
      parsed.data.line2,
      parsed.data.city,
      parsed.data.state,
      parsed.data.postalCode,
      parsed.data.isDefault ? 1 : 0
    );

  const created = db.prepare('SELECT * FROM addresses WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ address: created });
});

apiRouter.delete('/account/addresses/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(id, req.auth!.userId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Address not found' });
    return;
  }
  res.json({ deleted: true });
});

apiRouter.post('/account/wishlist/:productId', requireAuth, (req: AuthedRequest, res: Response) => {
  const productId = Number(req.params.productId);
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!exists) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  db.prepare('INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)').run(req.auth!.userId, productId);
  res.json({ saved: true });
});

apiRouter.delete('/account/wishlist/:productId', requireAuth, (req: AuthedRequest, res: Response) => {
  const productId = Number(req.params.productId);
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(req.auth!.userId, productId);
  res.json({ removed: true });
});

// ==========================================
// ADMIN AUTHENTICATION & SETUP ROUTES
// ==========================================

apiRouter.get('/admin/setup-status', (_req: Request, res: Response) => {
  const adminCount = db
    .prepare("SELECT COUNT(*) as cnt FROM users WHERE role IN ('admin', 'manager')")
    .get() as { cnt: number };
  const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  res.json({
    hasAdmin: adminCount.cnt > 0,
    hasEnvPasscode,
  });
});

// One-time atomic first-run admin claim route
apiRouter.post('/admin/bootstrap', (req: Request, res: Response) => {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    res.status(403).json({ error: 'Admin access is governed by the server passcode secret.' });
    return;
  }

  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide your admin name, valid email, and password (min 8 characters).' });
    return;
  }

  try {
    const created = db.transaction(() => {
      const adminCount = db
        .prepare("SELECT COUNT(*) as cnt FROM users WHERE role IN ('admin', 'manager')")
        .get() as { cnt: number };
      if (adminCount.cnt > 0) {
        throw new Error('Admin account has already been claimed.');
      }

      const email = parsed.data.email.toLowerCase();
      const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existingUser) {
        throw new Error('Email already registered as a customer.');
      }

      const hash = hashPassword(parsed.data.password);
      const resInsert = db
        .prepare("INSERT INTO users (name, email, phone, password_hash, role, status) VALUES (?, ?, '', ?, 'admin', 'active')")
        .run(parsed.data.name, email, hash);

      const userId = resInsert.lastInsertRowid as number;
      return { id: userId, name: parsed.data.name, email, role: 'admin' as const };
    })();

    const token = signToken({ userId: created.id, email: created.email, name: created.name, role: 'admin' });
    res.status(201).json({ token, user: created });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to claim admin workspace.';
    res.status(409).json({ error: msg });
  }
});

apiRouter.post('/admin/login', (req: Request, res: Response) => {
  const schema = z.object({
    email: z.string().trim().email().optional(),
    password: z.string().optional(),
    passcode: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid credentials payload' });
    return;
  }

  if (parsed.data.passcode) {
    if (!verifyEnvAdminPasscode(parsed.data.passcode)) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }
    const token = signToken({
      userId: 0,
      email: 'admin@malabikafashion.in',
      name: 'Malabika Administrator',
      role: 'admin',
    });
    res.json({
      token,
      user: { id: 0, name: 'Malabika Administrator', email: 'admin@malabikafashion.in', role: 'admin' },
    });
    return;
  }

  if (!parsed.data.email || !parsed.data.password) {
    res.status(400).json({ error: 'Admin email and password are required.' });
    return;
  }

  const user = db
    .prepare("SELECT id, name, email, password_hash, role, status FROM users WHERE email = ? AND role IN ('admin', 'manager')")
    .get(parsed.data.email.toLowerCase()) as
    | { id: number; name: string; email: string; password_hash: string; role: 'admin' | 'manager'; status: string }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email, name: user.name, role: user.role });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// ==========================================
// ADMIN PROTECTED MANAGEMENT ROUTES
// ==========================================

apiRouter.get('/admin/dashboard', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const revenueRow = db
    .prepare("SELECT COALESCE(SUM(total_amount), 0) as totalRevenue, COUNT(*) as orderCount FROM orders WHERE order_status NOT IN ('Cancelled', 'Refunded')")
    .get() as { totalRevenue: number; orderCount: number };
  const totalOrders = db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as { cnt: number };
  const totalCustomers = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'").get() as { cnt: number };
  const totalProducts = db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
  const subscriberCount = db.prepare('SELECT COUNT(*) as cnt FROM newsletter_subscribers').get() as { cnt: number };

  const recentOrders = db
    .prepare('SELECT id, order_number, customer_name, total_amount, payment_method, order_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8')
    .all();

  const salesSeries = db
    .prepare(
      `SELECT strftime('%Y-%m-%d', created_at) as day,
              COALESCE(SUM(total_amount), 0) as revenue,
              COUNT(*) as orders
       FROM orders
       WHERE order_status NOT IN ('Cancelled', 'Refunded')
       GROUP BY day
       ORDER BY day ASC
       LIMIT 14`
    )
    .all();

  const categoryBreakdown = db
    .prepare(
      `SELECT c.name as category, COUNT(p.id) as productCount, COALESCE(SUM(p.stock), 0) as stockTotal
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       WHERE c.parent_id IS NULL
       GROUP BY c.id`
    )
    .all();

  const lowStockProducts = db
    .prepare('SELECT id, sku, name, stock, sale_price FROM products WHERE stock <= 25 ORDER BY stock ASC LIMIT 5')
    .all();

  res.json({
    metrics: {
      totalRevenue: revenueRow.totalRevenue,
      activeOrders: revenueRow.orderCount,
      totalOrders: totalOrders.cnt,
      totalCustomers: totalCustomers.cnt,
      totalProducts: totalProducts.cnt,
      subscriberCount: subscriberCount.cnt,
    },
    recentOrders,
    salesSeries,
    categoryBreakdown,
    lowStockProducts,
  });
});

// Admin Products CRUD
const adminProductSchema = z.object({
  sku: z.string().trim().min(3).max(40),
  name: z.string().trim().min(2).max(160),
  categoryId: z.number().int().positive(),
  subcategory: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().min(5).max(3000),
  mrp: z.number().int().positive(),
  salePrice: z.number().int().positive(),
  stock: z.number().int().min(0),
  isFeatured: z.boolean().optional().default(false),
  status: z.enum(['active', 'draft', 'archived']).optional().default('active'),
  seoTitle: z.string().trim().max(160).optional().default(''),
  seoDescription: z.string().trim().max(300).optional().default(''),
  specifications: z.record(z.string(), z.string()).optional().default({}),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        altText: z.string().trim().optional().default(''),
        variantLabel: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
  variants: z
    .array(
      z.object({
        size: z.string().trim().optional().default(''),
        color: z.string().trim().optional().default(''),
        model: z.string().trim().optional().default(''),
        skuSuffix: z.string().trim().optional().default(''),
        priceDelta: z.number().int().optional().default(0),
        stock: z.number().int().min(0).optional().default(10),
      })
    )
    .optional()
    .default([]),
});

apiRouter.post('/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
  const parsed = adminProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product fields. Ensure SKU, name, price, and description are filled.' });
    return;
  }
  const d = parsed.data;
  const slug = `${slugify(d.name)}-${d.sku.toLowerCase().slice(-4)}`;

  try {
    const prodId = db.transaction(() => {
      const insert = db
        .prepare(
          `INSERT INTO products (
            sku, name, slug, category_id, subcategory, description, mrp, sale_price,
            stock, is_featured, status, specifications_json, seo_title, seo_description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          d.sku,
          d.name,
          slug,
          d.categoryId,
          d.subcategory,
          d.description,
          d.mrp,
          d.salePrice,
          d.stock,
          d.isFeatured ? 1 : 0,
          d.status,
          JSON.stringify(d.specifications),
          d.seoTitle || `${d.name} | Malabika Fashion`,
          d.seoDescription || d.description.slice(0, 155)
        );
      const id = insert.lastInsertRowid as number;
      const imgStmt = db.prepare(
        'INSERT INTO product_images (product_id, url, alt_text, variant_label, sort_order) VALUES (?, ?, ?, ?, ?)'
      );
      const imagesToSave = d.images.length > 0 ? d.images : [{ url: 'studio://product-custom-luxury', altText: d.name, variantLabel: '' }];
      imagesToSave.forEach((img, idx) => {
        imgStmt.run(id, img.url, img.altText || d.name, img.variantLabel || '', idx);
      });

      const varStmt = db.prepare(
        'INSERT INTO product_variants (product_id, size, color, model, sku_suffix, price_delta, stock) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      d.variants.forEach((v) => {
        varStmt.run(id, v.size, v.color, v.model, v.skuSuffix, v.priceDelta, v.stock);
      });
      return id;
    })();

    const row = db
      .prepare('SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?')
      .get(prodId) as ProductRow;
    res.status(201).json({ product: enrichProducts([row])[0] });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product (SKU may already exist).' });
  }
});

apiRouter.put('/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = adminProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product update payload.' });
    return;
  }
  const d = parsed.data;

  try {
    db.transaction(() => {
      db.prepare(
        `UPDATE products SET
          sku = ?, name = ?, category_id = ?, subcategory = ?, description = ?,
          mrp = ?, sale_price = ?, stock = ?, is_featured = ?, status = ?,
          specifications_json = ?, seo_title = ?, seo_description = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        d.sku,
        d.name,
        d.categoryId,
        d.subcategory,
        d.description,
        d.mrp,
        d.salePrice,
        d.stock,
        d.isFeatured ? 1 : 0,
        d.status,
        JSON.stringify(d.specifications),
        d.seoTitle,
        d.seoDescription,
        id
      );

      if (d.images.length > 0) {
        db.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
        const imgStmt = db.prepare(
          'INSERT INTO product_images (product_id, url, alt_text, variant_label, sort_order) VALUES (?, ?, ?, ?, ?)'
        );
        d.images.forEach((img, idx) => {
          imgStmt.run(id, img.url, img.altText || d.name, img.variantLabel || '', idx);
        });
      }

      db.prepare('DELETE FROM product_variants WHERE product_id = ?').run(id);
      const varStmt = db.prepare(
        'INSERT INTO product_variants (product_id, size, color, model, sku_suffix, price_delta, stock) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      d.variants.forEach((v) => {
        varStmt.run(id, v.size, v.color, v.model, v.skuSuffix, v.priceDelta, v.stock);
      });
    })();

    const row = db
      .prepare('SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?')
      .get(id) as ProductRow;
    res.json({ product: enrichProducts([row])[0] });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update product.' });
  }
});

apiRouter.delete('/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const usedInOrders = db.prepare('SELECT COUNT(*) as cnt FROM order_items WHERE product_id = ?').get(id) as { cnt: number };
  if (usedInOrders.cnt > 0) {
    db.prepare("UPDATE products SET status = 'archived' WHERE id = ?").run(id);
    res.json({ archived: true });
    return;
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// Admin Categories CRUD
apiRouter.get('/admin/categories', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const categories = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) as product_count
       FROM categories c
       ORDER BY c.display_order ASC, c.id ASC`
    )
    .all();
  res.json({ categories });
});

apiRouter.post('/admin/categories', requireAdmin, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    parentId: z.number().int().positive().nullable().optional().default(null),
    description: z.string().trim().max(300).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(parsed.data.name);
  const resInsert = db
    .prepare('INSERT INTO categories (name, slug, parent_id, description, display_order) VALUES (?, ?, ?, ?, 20)')
    .run(parsed.data.name, slug, parsed.data.parentId, parsed.data.description);
  const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ category: created });
});

apiRouter.put('/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    parentId: z.number().int().positive().nullable().optional().default(null),
    description: z.string().trim().max(300).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  db.prepare('UPDATE categories SET name = ?, slug = ?, parent_id = ?, description = ? WHERE id = ?').run(
    parsed.data.name,
    slugify(parsed.data.name),
    parsed.data.parentId,
    parsed.data.description,
    id
  );
  const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.json({ category: updated });
});

apiRouter.delete('/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const hasProducts = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE category_id = ?').get(id) as { cnt: number };
  if (hasProducts.cnt > 0) {
    res.status(400).json({ error: 'Reassign products in this category before deleting.' });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// Admin Orders Management
apiRouter.get('/admin/orders', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({ ...o, items: getItems.all(o.id as number) }));
  res.json({ orders: enriched });
});

apiRouter.patch('/admin/orders/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const schema = z.object({
    orderStatus: z.enum(['Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Refunded']),
    paymentStatus: z.enum(['pending', 'paid', 'refunded', 'failed']).optional(),
    trackingNote: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update' });
    return;
  }

  const current = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
    | { id: number; order_number: string; customer_email: string; order_status: string; payment_status: string }
    | undefined;
  if (!current) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const newStatus = parsed.data.orderStatus;
  const newPayStatus =
    parsed.data.paymentStatus || (newStatus === 'Refunded' ? 'refunded' : newStatus === 'Delivered' ? 'paid' : current.payment_status);

  db.transaction(() => {
    if (
      (newStatus === 'Cancelled' || newStatus === 'Refunded') &&
      current.order_status !== 'Cancelled' &&
      current.order_status !== 'Refunded'
    ) {
      const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(id) as Array<{
        product_id: number;
        quantity: number;
      }>;
      for (const item of items) {
        db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.product_id);
      }
    }

    db.prepare(
      "UPDATE orders SET order_status = ?, payment_status = ?, tracking_note = COALESCE(?, tracking_note), updated_at = datetime('now') WHERE id = ?"
    ).run(newStatus, newPayStatus, parsed.data.trackingNote || null, id);

    db.prepare('INSERT INTO email_logs (recipient_email, subject, body_summary, order_number) VALUES (?, ?, ?, ?)').run(
      current.customer_email,
      `Order ${current.order_number} Status: ${newStatus}`,
      parsed.data.trackingNote || `Your order status is now ${newStatus}.`,
      current.order_number
    );
  })();

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
  res.json({ order: { ...updated, items } });
});

// Admin Customers
apiRouter.get('/admin/customers', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const customers = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
              COUNT(o.id) as order_count,
              COALESCE(SUM(o.total_amount), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all();
  res.json({ customers });
});

apiRouter.patch('/admin/customers/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['active', 'suspended']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  db.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ? AND role = 'customer'").run(
    parsed.data.status,
    id
  );
  res.json({ updated: true });
});

// Admin Marketing: Coupons, Banners, Newsletter
apiRouter.get('/admin/marketing', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const coupons = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
  const banners = db.prepare('SELECT * FROM banners ORDER BY sort_order ASC, id ASC').all();
  const subscribers = db.prepare('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC').all();
  const emailLogs = db.prepare('SELECT * FROM email_logs ORDER BY created_at DESC LIMIT 20').all();
  res.json({ coupons, banners, subscribers, emailLogs });
});

apiRouter.post('/admin/coupons', requireAdmin, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    code: z.string().trim().min(3).max(30),
    description: z.string().trim().min(3).max(200),
    discountType: z.enum(['percent', 'flat']),
    discountValue: z.number().int().positive(),
    minOrderAmount: z.number().int().min(0).default(0),
    maxDiscount: z.number().int().min(0).default(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon data' });
    return;
  }
  const d = parsed.data;
  const resInsert = db
    .prepare(
      'INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, active) VALUES (?, ?, ?, ?, ?, ?, 1)'
    )
    .run(d.code.toUpperCase(), d.description, d.discountType, d.discountValue, d.minOrderAmount, d.maxDiscount);
  const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ coupon });
});

apiRouter.patch('/admin/coupons/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }
  db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(parsed.data.active ? 1 : 0, id);
  res.json({ updated: true });
});

apiRouter.delete('/admin/coupons/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  res.json({ deleted: true });
});

apiRouter.post('/admin/banners', requireAdmin, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    title: z.string().trim().min(2).max(200),
    subtitle: z.string().trim().max(300),
    ctaLabel: z.string().trim().min(1).max(60),
    ctaLink: z.string().trim().min(1).max(120),
    placement: z.enum(['promo_bar', 'hero', 'collection']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid banner details' });
    return;
  }
  const d = parsed.data;
  const resInsert = db
    .prepare('INSERT INTO banners (title, subtitle, cta_label, cta_link, placement, active, sort_order) VALUES (?, ?, ?, ?, ?, 1, 10)')
    .run(d.title, d.subtitle, d.ctaLabel, d.ctaLink, d.placement);
  const banner = db.prepare('SELECT * FROM banners WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ banner });
});

apiRouter.patch('/admin/banners/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }
  db.prepare('UPDATE banners SET active = ? WHERE id = ?').run(parsed.data.active ? 1 : 0, id);
  res.json({ updated: true });
});

apiRouter.delete('/admin/banners/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// Admin Reviews Moderation
apiRouter.get('/admin/reviews', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const reviews = db
    .prepare(
      `SELECT r.*, p.name as product_name, p.sku
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       ORDER BY r.created_at DESC`
    )
    .all();
  res.json({ reviews });
});

apiRouter.patch('/admin/reviews/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['pending', 'approved', 'rejected']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review status' });
    return;
  }
  const review = db.prepare('SELECT product_id FROM reviews WHERE id = ?').get(id) as { product_id: number } | undefined;
  if (!review) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(parsed.data.status, id);
  recalculateProductRating(review.product_id);
  res.json({ updated: true });
});

apiRouter.delete('/admin/reviews/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const review = db.prepare('SELECT product_id FROM reviews WHERE id = ?').get(id) as { product_id: number } | undefined;
  if (!review) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  recalculateProductRating(review.product_id);
  res.json({ deleted: true });
});

// Admin Website Settings & Security Team
apiRouter.get('/admin/settings', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const settings = getSettingsMap();
  const team = db
    .prepare("SELECT id, name, email, role, status, created_at FROM users WHERE role IN ('admin', 'manager') ORDER BY id ASC")
    .all();
  res.json({ settings, team });
});

apiRouter.put('/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
  const parsed = z.record(z.string(), z.string()).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings object' });
    return;
  }
  const upsert = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  db.transaction(() => {
    for (const [k, v] of Object.entries(parsed.data)) {
      upsert.run(k, v);
    }
  })();
  res.json({ settings: getSettingsMap() });
});

apiRouter.post('/admin/team', requireAdmin, (req: AuthedRequest, res: Response) => {
  if (req.auth!.role !== 'admin') {
    res.status(403).json({ error: 'Only primary admins can create team accounts.' });
    return;
  }
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(120),
    role: z.enum(['admin', 'manager']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid team member fields' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) {
    res.status(409).json({ error: 'Email already exists' });
    return;
  }
  const resInsert = db
    .prepare("INSERT INTO users (name, email, phone, password_hash, role, status) VALUES (?, ?, '', ?, ?, 'active')")
    .run(parsed.data.name, email, hashPassword(parsed.data.password), parsed.data.role);
  const member = db
    .prepare('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?')
    .get(resInsert.lastInsertRowid);
  res.status(201).json({ member });
});

apiRouter.patch('/admin/profile', requireAdmin, (req: AuthedRequest, res: Response) => {
  if (req.auth!.userId === 0) {
    res.status(400).json({ error: 'Passcode session profile is managed via environment settings.' });
    return;
  }
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(8).max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile fields' });
    return;
  }
  const userId = req.auth!.userId;
  if (parsed.data.newPassword) {
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as { password_hash: string };
    if (!parsed.data.currentPassword || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    db.prepare("UPDATE users SET name = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.name,
      hashPassword(parsed.data.newPassword),
      userId
    );
  } else {
    db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?").run(parsed.data.name, userId);
  }
  res.json({ updated: true, name: parsed.data.name });
});
