import crypto from 'crypto';
import { db, initSchema } from '../server/db.ts';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function seedDatabase(): void {
  initSchema();

  const existingProducts = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (existingProducts.count > 0) {
    // Migrate previously seeded brand strings to Malabika Fashion if still present
    const storeNameRow = db.prepare("SELECT value FROM site_settings WHERE key = 'store_name'").get() as { value: string } | undefined;
    if (storeNameRow?.value === 'Ikka Fashion') {
      db.transaction(() => {
        db.prepare("UPDATE site_settings SET value = REPLACE(REPLACE(value, 'Ikka Fashion', 'Malabika Fashion'), 'ikkafashion.in', 'malabikafashion.in')").run();
        db.prepare("UPDATE products SET seo_title = REPLACE(seo_title, 'Ikka Fashion', 'Malabika Fashion'), seo_description = REPLACE(seo_description, 'Ikka Fashion', 'Malabika Fashion')").run();
        db.prepare("UPDATE blog_posts SET author = REPLACE(author, 'Ikka', 'Malabika')").run();
        db.prepare("UPDATE coupons SET code = 'MALABIKA250' WHERE code = 'IKKA250'").run();
        db.prepare("UPDATE orders SET order_number = REPLACE(order_number, 'IKKA-', 'MLBK-'), coupon_code = REPLACE(coupon_code, 'IKKA250', 'MALABIKA250'), payment_reference = REPLACE(payment_reference, 'IKKA', 'MLBK')").run();
        db.prepare("UPDATE email_logs SET subject = REPLACE(REPLACE(subject, 'Ikka Fashion', 'Malabika Fashion'), 'IKKA-', 'MLBK-'), order_number = REPLACE(order_number, 'IKKA-', 'MLBK-')").run();
      })();
    }

    // Migrate existing studio:// product images to generated studio photography and remove placeholder detail tiles
    db.transaction(() => {
      const urlMigrations: Array<[string, string]> = [
        ['studio://product-04-loreal-professional-kit', '/src/assets/images/loreal_professional_kit_1796478410063.jpg'],
        ['studio://product-05-lavie-broxa', '/src/assets/images/lavie_broxa_handbag_1796478412920.jpg'],
        ['studio://product-07-lavie-classic-tote', '/src/assets/images/lavie_classic_tote_1796478411056.jpg'],
        ['studio://product-09-herbal-soap', '/src/assets/images/botanical_herbal_soap_1796478411498.jpg'],
        ['studio://product-10-pink-tft-smartwatch', '/src/assets/images/pink_tft_smartwatch_1796478412127.jpg'],
        ['studio://product-11-womens-trimmer', '/src/assets/images/womens_beauty_trimmer_1796478410304.jpg'],
      ];
      const updateImg = db.prepare('UPDATE product_images SET url = ? WHERE url = ?');
      for (const [oldUrl, newUrl] of urlMigrations) {
        updateImg.run(newUrl, oldUrl);
      }
      db.prepare("DELETE FROM product_images WHERE url LIKE 'studio://detail-%'").run();

      // Populate verified customer-with-product-in-hand review photos on existing DB if empty
      const reviewPhotoMigrations: Array<{ sku: string; imageUrl: string; comment: string }> = [
        {
          sku: 'B0DEMO0002',
          imageUrl: '/src/assets/images/review_customer_handbag_1796479290695.jpg',
          comment:
            'Unboxed my parcel this morning in Durgapur — the leather grain and gold lock look genuinely bespoke in person. Holds my phone, compact, and diary comfortably.',
        },
        {
          sku: 'B0DEMO0004',
          imageUrl: '/src/assets/images/review_customer_hair_kit_1796479291520.jpg',
          comment:
            'Received the three-piece kit neatly sealed. After my very first wash, my hair feels weighty, smooth, and resilient without needing a salon appointment.',
        },
        {
          sku: 'B0DEMO0006',
          imageUrl: '/src/assets/images/review_customer_tote_1796479290757.jpg',
          comment:
            'Just unpacked my order right on time — carries my MacBook Air, charger, and makeup pouch while looking effortlessly put together.',
        },
        {
          sku: 'B0DEMO0010',
          imageUrl: '/src/assets/images/review_customer_smartwatch_1796479290339.jpg',
          comment:
            'Put it straight on my wrist after delivery! Super lightweight blush strap with a crisp screen, and it paired effortlessly with my phone.',
        },
      ];
      const findFirstReview = db.prepare(
        "SELECT r.id, COALESCE(r.image_url, '') as image_url FROM reviews r JOIN products p ON r.product_id = p.id WHERE p.sku = ? ORDER BY r.id ASC LIMIT 1"
      );
      const updateReviewPhoto = db.prepare('UPDATE reviews SET image_url = ?, comment = ? WHERE id = ?');
      for (const mig of reviewPhotoMigrations) {
        const row = findFirstReview.get(mig.sku) as { id: number; image_url: string } | undefined;
        if (row && !row.image_url) {
          updateReviewPhoto.run(mig.imageUrl, mig.comment, row.id);
        }
      }
    })();
    return;
  }

  const insertCategory = db.prepare(
    'INSERT INTO categories (name, slug, parent_id, description, display_order) VALUES (?, ?, ?, ?, ?)'
  );

  const catHairCare = insertCategory.run(
    'Hair Care',
    'hair-care',
    null,
    'Botanical elixirs and colour-preserving hair rituals formulated for luminous strength.',
    1
  ).lastInsertRowid as number;

  const catProHairCare = insertCategory.run(
    'Professional Hair Care',
    'professional-hair-care',
    catHairCare,
    'Salon-grade keratin and restorative treatments tailored for intensive home rituals.',
    2
  ).lastInsertRowid as number;

  const catBags = insertCategory.run(
    "Women's Bags",
    'womens-bags',
    null,
    'Architectural silhouettes, supple vegan calfskin, and signature monogram totes.',
    3
  ).lastInsertRowid as number;

  const catGadgets = insertCategory.run(
    'Smart Gadgets',
    'smart-gadgets',
    null,
    'Refined wellness wearables pairing precision biometrics with jewellery-grade finishes.',
    4
  ).lastInsertRowid as number;

  const catBeauty = insertCategory.run(
    'Beauty & Personal Care',
    'beauty-personal-care',
    null,
    'Cold-processed botanical cleansers and precision grooming instruments.',
    5
  ).lastInsertRowid as number;

  // Subcategories
  insertCategory.run('Serums & Oils', 'serums-oils', catHairCare, 'Lightweight cold-pressed hair elixirs.', 6);
  insertCategory.run('Structured Handbags', 'structured-handbags', catBags, 'Top-handle and flap silhouettes.', 7);
  insertCategory.run('Tote Bags', 'tote-bags', catBags, 'Capacious carryalls for work and travel.', 8);
  insertCategory.run('Smartwatches', 'smartwatches', catGadgets, 'AMOLED & TFT sleep and fitness watches.', 9);
  insertCategory.run('Bath & Grooming', 'bath-grooming', catBeauty, 'Artisanal soaps and personal trimmers.', 10);

  const productsSeed = [
    {
      sku: 'B0DEMO0001',
      name: 'Herbal Nourishing Hair Serum',
      categoryId: catHairCare,
      subcategory: 'Serums & Oils',
      description:
        'A weightless botanical elixir infused with cold-pressed rosemary, Moroccan argan, and bhringraj to seal split ends with mirror-like radiance. Designed for humid Indian climates to tame frizz without silicones or residue.',
      mrp: 499,
      salePrice: 349,
      stock: 50,
      rating: 4.7,
      isFeatured: 1,
      specs: {
        Volume: '50 ml / 1.7 fl oz',
        KeyActives: 'Rosemary Leaf Extract, Argan Oil, Vitamin E',
        HairType: 'All hair types, frizz-prone & chemically treated',
        Formulation: 'Paraben-free, Mineral Oil-free, Cruelty-free',
        Origin: 'Formulated in India'
      },
      seoTitle: 'Herbal Nourishing Hair Serum (50ml) | Malabika Fashion',
      seoDescription:
        'Shop Herbal Nourishing Hair Serum with rosemary and argan oil at Malabika Fashion Durgapur. Weightless frizz control and glossy shine for ₹349.',
      images: [
        { url: '/src/assets/images/product_hair_serum_1796476817966.jpg', alt: 'Herbal Nourishing Hair Serum amber bottle', variant: '50ml' }
      ],
      variants: [
        { size: '50 ml', color: 'Amber Glass', model: 'Classic Dropper', suffix: '50ML', delta: 0, stock: 32 },
        { size: '100 ml', color: 'Amber Glass', model: 'Atelier Pump', suffix: '100ML', delta: 250, stock: 18 }
      ],
      reviews: [
        { author: 'Ananya Chatterjee', rating: 5, title: 'Zero grease, pure silk finish', comment: 'Just two drops after towel drying keeps my curls soft even through Durgapur monsoon humidity.' },
        { author: 'Ritika Sen', rating: 4, title: 'Subtle herbal scent', comment: 'Feels genuinely calming and leaves hair noticeably glossier by the third wash.' }
      ]
    },
    {
      sku: 'B0DEMO0002',
      name: "Elegant Black Women's Handbag",
      categoryId: catBags,
      subcategory: 'Structured Handbags',
      description:
        'Sculpted in fine-grained matte vegan calfskin with brushed champagne-gold turn-lock hardware, this architectural top-handle bag transitions effortlessly from boardroom to evening soirees. Features dual interior gussets and a detachable crossbody strap.',
      mrp: 1799,
      salePrice: 1299,
      stock: 35,
      rating: 4.8,
      isFeatured: 1,
      specs: {
        Dimensions: '26 cm × 19 cm × 11 cm',
        Material: 'Pebbled Vegan Calfskin Leather',
        Hardware: 'Brushed Champagne Gold Turn-Lock',
        Compartments: '2 main sections, 1 zip pocket, 2 card slots',
        Strap: 'Top handle + adjustable 115 cm crossbody strap'
      },
      seoTitle: "Elegant Black Women's Handbag | Malabika Fashion",
      seoDescription:
        "Discover our signature structured black women's handbag with champagne gold clasp. Crafted for timeless elegance at ₹1,299.",
      images: [
        { url: '/src/assets/images/product_black_handbag_1796476818929.jpg', alt: "Elegant Black Women's Handbag front studio view", variant: 'Obsidian Black' }
      ],
      variants: [
        { size: 'Medium', color: 'Obsidian Black', model: 'Gold Clasp', suffix: 'BLK-M', delta: 0, stock: 22 },
        { size: 'Petite', color: 'Obsidian Black', model: 'Evening Edit', suffix: 'BLK-S', delta: -150, stock: 13 }
      ],
      reviews: [
        {
          author: 'Meenakshi Roy',
          rating: 5,
          title: 'Looks thrice the price',
          comment: 'Unboxed my parcel this morning in Durgapur — the leather grain and gold lock look genuinely bespoke in person. Holds my phone, compact, and diary comfortably.',
          imageUrl: '/src/assets/images/review_customer_handbag_1796479290695.jpg'
        },
        { author: 'Debolina Mukherjee', rating: 5, title: 'Structured and upright', comment: 'Does not slouch when placed on a table. Arrived neatly boxed in a dust bag.' }
      ]
    },
    {
      sku: 'B0DEMO0003',
      name: "L'Oréal Hair Colour Shampoo & Mask Set",
      categoryId: catHairCare,
      subcategory: 'Colour & Repair',
      description:
        'A dual-step colour-locking ritual engineered with resveratrol polyphenols and UV-shielding amino acids to preserve salon vibrancy for up to eight weeks. Gently cleanses without stripping pigments while drenching lengths in velvety hydration.',
      mrp: 999,
      salePrice: 699,
      stock: 40,
      rating: 4.6,
      isFeatured: 1,
      specs: {
        Contents: '250 ml Colour Protect Shampoo + 200 ml Deep Mask',
        KeyActives: 'Resveratrol, Panthenol, Silk Amino Acids',
        SulfateFree: 'Yes, gentle colour-safe surfactants',
        Benefit: 'Up to 8 weeks colour brilliance & heat protection',
        ShelfLife: '36 months from manufacture'
      },
      seoTitle: "L'Oréal Hair Colour Shampoo & Mask Set | Malabika Fashion",
      seoDescription:
        "Protect colour-treated hair with L'Oréal Hair Colour Shampoo & Mask Set. Sulfate-free radiance duo available at Malabika Fashion for ₹699.",
      images: [
        { url: '/src/assets/images/product_loreal_colour_care_1796476818533.jpg', alt: "L'Oréal Hair Colour Shampoo and Mask Set", variant: 'Standard Duo' }
      ],
      variants: [
        { size: '250ml + 200ml', color: 'Burgundy Edition', model: 'Vitamino Duo', suffix: 'DUO', delta: 0, stock: 28 },
        { size: '500ml + 250ml', color: 'Burgundy Edition', model: 'Value Salon Duo', suffix: 'XL', delta: 350, stock: 12 }
      ],
      reviews: [
        { author: 'Sohini Banerjee', rating: 5, title: 'Saved my balayage', comment: 'My caramel highlights usually turn brassy in two weeks; this duo kept them luminous for over a month.' }
      ]
    },
    {
      sku: 'B0DEMO0004',
      name: "L'Oréal Professional Hair Care Kit",
      categoryId: catProHairCare,
      subcategory: 'Salon Kits',
      description:
        'A complete three-piece salon restoration suite combining molecular bond-repair cleanser, ceramide masque, and thermal-shield leave-in cream. Restores elasticity to heat-styled and chemically processed hair from the very first session.',
      mrp: 1599,
      salePrice: 1199,
      stock: 25,
      rating: 4.8,
      isFeatured: 0,
      specs: {
        Contents: '300 ml Shampoo + 250 ml Masque + 90 ml Repair Cream',
        Technology: 'Gold Quinoa + Protein Bond Complex',
        ThermalShield: 'Up to 230°C blow-dry & iron protection',
        Target: 'Damaged, bleached, or brittle strands',
        Packaging: 'Recyclable salon-grade coffret'
      },
      seoTitle: "L'Oréal Professional Hair Care Kit | Malabika Fashion",
      seoDescription:
        "Salon-grade 3-step hair repair kit by L'Oréal Professional. Restore strength and shine at home for ₹1,199.",
      images: [
        { url: '/src/assets/images/loreal_professional_kit_1796478410063.jpg', alt: "L'Oréal Professional Hair Care Kit 3-piece luxury coffret", variant: '3-Piece Kit' }
      ],
      variants: [
        { size: '3-Piece Full Kit', color: 'Champagne Gold', model: 'Absolut Repair', suffix: 'KIT', delta: 0, stock: 25 }
      ],
      reviews: [
        {
          author: 'Priyanka Dasgupta',
          rating: 5,
          title: 'Salon results on Sunday mornings',
          comment: 'Received the three-piece kit neatly sealed. After my very first wash, my hair feels weighty, smooth, and resilient without needing a salon appointment.',
          imageUrl: '/src/assets/images/review_customer_hair_kit_1796479291520.jpg'
        }
      ]
    },
    {
      sku: 'B0DEMO0005',
      name: 'Lavie Broxa Flap Handbag',
      categoryId: catBags,
      subcategory: 'Structured Handbags',
      description:
        'A sleek saddle-inspired flap silhouette by Lavie crafted in supple pebble-textured faux leather with an artisanal stitch border and gold bar clasp. Light on the shoulder yet thoughtfully partitioned for daily essentials.',
      mrp: 1499,
      salePrice: 1140,
      stock: 30,
      rating: 4.7,
      isFeatured: 0,
      specs: {
        Dimensions: '24 cm × 17 cm × 9 cm',
        Material: 'Textured Faux Leather with Polyester Twill Lining',
        Closure: 'Magnetic Flap with Metallic Bar Accent',
        Strap: 'Convertible shoulder & crossbody chain-leather strap',
        Weight: '460 g'
      },
      seoTitle: 'Lavie Broxa Flap Handbag | Malabika Fashion',
      seoDescription:
        'Shop the Lavie Broxa Flap Handbag in Rose Taupe and Espresso at Malabika Fashion. Refined everyday crossbody for ₹1,140.',
      images: [
        { url: '/src/assets/images/lavie_broxa_handbag_1796478412920.jpg', alt: 'Lavie Broxa Flap Handbag in rose taupe pebbled leatherette', variant: 'Rose Taupe' }
      ],
      variants: [
        { size: 'One Size', color: 'Rose Taupe', model: 'Broxa Flap', suffix: 'TAUPE', delta: 0, stock: 18 },
        { size: 'One Size', color: 'Warm Espresso', model: 'Broxa Flap', suffix: 'ESP', delta: 0, stock: 12 }
      ],
      reviews: [
        { author: 'Nandini Ghosh', rating: 5, title: 'Effortless brunch companion', comment: 'The rose taupe shade pairs with both ethnic kurtas and tailored trousers.' }
      ]
    },
    {
      sku: 'B0DEMO0006',
      name: 'Lavie Large Monogram Tote Bag',
      categoryId: catBags,
      subcategory: 'Tote Bags',
      description:
        'An expansive executive tote showcasing Lavie’s tonal espresso monogram canvas framed by saddle-tan leatherette straps and a detachable padlock charm. Accommodates a 14-inch laptop, cosmetics pouch, and travel folio with structured poise.',
      mrp: 1999,
      salePrice: 1499,
      stock: 45,
      rating: 4.8,
      isFeatured: 1,
      specs: {
        Dimensions: '37 cm × 28 cm × 13 cm',
        Capacity: 'Fits up to 14-inch laptop & A4 documents',
        Material: 'Coated Monogram Canvas & Tan Vegan Leather Trim',
        Closure: 'Full top zip with brass padlock luggage tag',
        Base: '4 protective metallic base studs'
      },
      seoTitle: 'Lavie Large Monogram Tote Bag | Malabika Fashion',
      seoDescription:
        'Elevate your workwear with the Lavie Large Monogram Tote Bag. Structured luxury carryall for ₹1,499 at Malabika Fashion.',
      images: [
        { url: '/src/assets/images/product_lavie_large_tote_1796476822602.jpg', alt: 'Lavie Large Monogram Tote Bag on travertine plinth', variant: 'Espresso Monogram' }
      ],
      variants: [
        { size: 'Large', color: 'Espresso & Tan', model: 'Monogram Signature', suffix: 'ESP-L', delta: 0, stock: 30 },
        { size: 'Large', color: 'Ivory & Caramel', model: 'Monogram Signature', suffix: 'IVR-L', delta: 0, stock: 15 }
      ],
      reviews: [
        {
          author: 'Ishita Sengupta',
          rating: 5,
          title: 'My everyday office staple',
          comment: 'Just unpacked my order right on time — carries my MacBook Air, charger, and makeup pouch while looking effortlessly put together.',
          imageUrl: '/src/assets/images/review_customer_tote_1796479290757.jpg'
        }
      ]
    },
    {
      sku: 'B0DEMO0007',
      name: 'Lavie Classic Tote Handbag',
      categoryId: catBags,
      subcategory: 'Tote Bags',
      description:
        'Understated, architectural, and enduringly versatile, the Lavie Classic Tote balances crisp vertical lines with soft, rolled shoulder handles. Finished in velvety stone-beige leatherette with subtle gold-embossed branding.',
      mrp: 1499,
      salePrice: 1099,
      stock: 38,
      rating: 4.6,
      isFeatured: 0,
      specs: {
        Dimensions: '34 cm × 26 cm × 12 cm',
        Material: 'Matte Smooth Vegan Leather',
        Interior: 'Central zip divider + slip pockets',
        HandleDrop: '24 cm comfortable shoulder drop',
        Weight: '620 g'
      },
      seoTitle: 'Lavie Classic Tote Handbag | Malabika Fashion',
      seoDescription:
        'Shop the minimalist Lavie Classic Tote Handbag in Stone Beige or Charcoal at Malabika Fashion for ₹1,099.',
      images: [
        { url: '/src/assets/images/lavie_classic_tote_1796478411056.jpg', alt: 'Lavie Classic Tote Handbag in stone beige vegan leather', variant: 'Stone Beige' }
      ],
      variants: [
        { size: 'Standard', color: 'Stone Beige', model: 'Classic Tote', suffix: 'BEIGE', delta: 0, stock: 22 },
        { size: 'Standard', color: 'Deep Wine', model: 'Classic Tote', suffix: 'WINE', delta: 0, stock: 16 }
      ],
      reviews: [
        { author: 'Tannistha Paul', rating: 5, title: 'Minimalist perfection', comment: 'Clean silhouette with zero loud logos. Very comfortable on the shoulder.' }
      ]
    },
    {
      sku: 'B0DEMO0008',
      name: 'Premium Smartwatch with Sleep Tracking',
      categoryId: catGadgets,
      subcategory: 'Smartwatches',
      description:
        'Crafted with a chamfered champagne-gold alloy case and a curved AMOLED dial, this precision wearable tracks deep, REM, and light sleep architecture alongside heart rate variability and cycle insights. Delivers up to 7 days of effortless battery life.',
      mrp: 3499,
      salePrice: 2499,
      stock: 20,
      rating: 4.7,
      isFeatured: 1,
      specs: {
        Display: '1.43" Curved AMOLED Always-On (466 × 466 px)',
        Sensors: 'Optical HR, SpO2, Sleep Staging, Stress & Cycle Tracker',
        WaterResistance: 'IP68 Swim & Splash Resistant',
        Battery: 'Up to 7 days typical use, magnetic fast charge',
        Compatibility: 'iOS 13+ and Android 8+ via Bluetooth 5.3'
      },
      seoTitle: 'Premium Smartwatch with Sleep Tracking | Malabika Fashion',
      seoDescription:
        'Track sleep stages, wellness, and notifications in style with our Champagne Gold AMOLED Smartwatch at ₹2,499.',
      images: [
        { url: '/src/assets/images/product_premium_smartwatch_1796476822635.jpg', alt: 'Premium Smartwatch with Sleep Tracking on travertine', variant: 'Champagne Taupe' }
      ],
      variants: [
        { size: '41 mm', color: 'Champagne Gold / Taupe', model: 'AMOLED Pro', suffix: 'TAUPE', delta: 0, stock: 12 },
        { size: '41 mm', color: 'Rose Gold / Milanese', model: 'AMOLED Pro', suffix: 'MIL', delta: 300, stock: 8 }
      ],
      reviews: [
        { author: 'Shreya Chakraborty', rating: 5, title: 'Finally a smartwatch that suits sarees & blazers', comment: 'Slender 41mm dial sits delicately on small wrists, and the sleep graph is remarkably insightful.' }
      ]
    },
    {
      sku: 'B0DEMO0009',
      name: 'Botanical Herbal Soap Set',
      categoryId: catBeauty,
      subcategory: 'Bath & Grooming',
      description:
        'A trio of small-batch, cold-processed artisanal bathing bars enriched with Darjeeling green tea, Kashmiri saffron, and cold-pressed sweet almond butter. Cleanses gently with a creamy botanical lather that respects the skin’s natural moisture barrier.',
      mrp: 349,
      salePrice: 249,
      stock: 60,
      rating: 4.5,
      isFeatured: 0,
      specs: {
        Contents: '3 × 100 g Cold-Processed Bars (Saffron, Rose Clay, Vetiver)',
        Base: 'Saponified Olive, Coconut & Shea Butter',
        FreeFrom: 'SLS, Synthetic Dyes, Parabens',
        CuringTime: '6 weeks natural air-cured',
        GiftBox: 'Cotton-ribbon linen keepsake box'
      },
      seoTitle: 'Botanical Herbal Soap Set (Set of 3) | Malabika Fashion',
      seoDescription:
        'Indulge in cold-processed Botanical Herbal Soaps crafted with saffron, rose clay, and vetiver. Set of 3 for ₹249.',
      images: [
        { url: '/src/assets/images/botanical_herbal_soap_1796478411498.jpg', alt: 'Botanical Herbal Soap Set linen box and three artisanal bars', variant: 'Trio Gift Box' }
      ],
      variants: [
        { size: '3 × 100 g', color: 'Assorted Botanicals', model: 'Linen Gift Box', suffix: 'TRIO', delta: 0, stock: 60 }
      ],
      reviews: [
        { author: 'Moumita Dey', rating: 5, title: 'Leaves skin supple, never tight', comment: 'Bought three boxes for festive gifting and kept one for myself. The vetiver bar smells divine.' }
      ]
    },
    {
      sku: 'B0DEMO0010',
      name: "Women's Luxury TFT Smartwatch (pink strap)",
      categoryId: catGadgets,
      subcategory: 'Smartwatches',
      description:
        'Featherlight and luminous in blush-rose silicone with a high-brightness TFT display and 100+ customizable minimalist watch faces. Engineered for all-day step, hydration, and menstrual wellness tracking with Bluetooth call alerts.',
      mrp: 1999,
      salePrice: 1499,
      stock: 32,
      rating: 4.6,
      isFeatured: 1,
      specs: {
        Display: '1.69" Full-Touch HD TFT (500 nits peak brightness)',
        Strap: 'Skin-safe Blush Pink Fluoroelastomer (quick-release 20mm)',
        Features: 'Bluetooth Calling, SpO2, 24/7 Heart Rate, Cycle Alerts',
        Battery: '5–6 days active battery life',
        Weight: '34 g ultra-light frame'
      },
      seoTitle: "Women's Luxury TFT Smartwatch (Pink Strap) | Malabika Fashion",
      seoDescription:
        'Blush pink luxury TFT smartwatch with Bluetooth calling and wellness tracking. Designed for women at ₹1,499.',
      images: [
        { url: '/src/assets/images/pink_tft_smartwatch_1796478412127.jpg', alt: "Women's Luxury TFT Smartwatch with blush pink strap", variant: 'Blush Pink' }
      ],
      variants: [
        { size: '40 mm', color: 'Blush Pink', model: 'TFT Calling Edition', suffix: 'PINK', delta: 0, stock: 22 },
        { size: '40 mm', color: 'Blush Pink + Extra Ivory Strap', model: 'Gift Duo', suffix: 'DUO', delta: 200, stock: 10 }
      ],
      reviews: [
        {
          author: 'Raima Biswas',
          rating: 5,
          title: 'Soft blush tone and crisp screen',
          comment: 'Put it straight on my wrist after delivery! Super lightweight blush strap with a crisp screen, and it paired effortlessly with my phone.',
          imageUrl: '/src/assets/images/review_customer_smartwatch_1796479290339.jpg'
        }
      ]
    },
    {
      sku: 'B0DEMO0011',
      name: "Women's Electric Beauty & Hair Trimmer",
      categoryId: catBeauty,
      subcategory: 'Bath & Grooming',
      description:
        'A whisper-quiet, lipstick-sized precision groomer finished in pearl champagne with hypoallergenic 18K gold-plated micro-blades. Effortlessly contours brows and removes fine facial peach fuzz painlessly with zero nicks or redness.',
      mrp: 899,
      salePrice: 599,
      stock: 28,
      rating: 4.7,
      isFeatured: 0,
      specs: {
        Blades: 'Hypoallergenic Rounded Stainless Steel + Gold-Plated Foil',
        Power: 'USB-C Rechargeable (90 min runtime per charge)',
        Attachments: 'Facial Groomer Head + Precision Brow Comb',
        NoiseLevel: 'Ultra-quiet < 42 dB micro-motor',
        Cleaning: 'Detachable washable IPX5 blade head + brush'
      },
      seoTitle: "Women's Electric Beauty & Hair Trimmer | Malabika Fashion",
      seoDescription:
        'Painless, travel-ready precision facial & eyebrow trimmer in pearl champagne. USB-C rechargeable for ₹599.',
      images: [
        { url: '/src/assets/images/womens_beauty_trimmer_1796478410304.jpg', alt: "Women's Electric Beauty and Hair Trimmer in pearl champagne", variant: 'Pearl Champagne' }
      ],
      variants: [
        { size: 'Travel Compact', color: 'Pearl Champagne', model: 'USB-C Dual Head', suffix: 'CHMP', delta: 0, stock: 28 }
      ],
      reviews: [
        { author: 'Kaveri Mitra', rating: 5, title: 'Essential in my vanity pouch', comment: 'No irritation on sensitive skin and holds charge for weeks.' }
      ]
    }
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (
      sku, name, slug, category_id, subcategory, description, mrp, sale_price, stock,
      rating, review_count, is_featured, status, specifications_json, seo_title, seo_description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)
  `);
  const insertImage = db.prepare(
    'INSERT INTO product_images (product_id, url, alt_text, variant_label, sort_order) VALUES (?, ?, ?, ?, ?)'
  );
  const insertVariant = db.prepare(
    'INSERT INTO product_variants (product_id, size, color, model, sku_suffix, price_delta, stock) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insertReview = db.prepare(
    'INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, image_url, status, verified_purchase) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 1)'
  );

  for (const item of productsSeed) {
    const slug = slugify(item.name);
    const productId = insertProduct.run(
      item.sku,
      item.name,
      slug,
      item.categoryId,
      item.subcategory,
      item.description,
      item.mrp,
      item.salePrice,
      item.stock,
      item.rating,
      item.reviews.length,
      item.isFeatured,
      JSON.stringify(item.specs),
      item.seoTitle,
      item.seoDescription
    ).lastInsertRowid as number;

    item.images.forEach((img, idx) => {
      insertImage.run(productId, img.url, img.alt, img.variant, idx);
    });

    item.variants.forEach((v) => {
      insertVariant.run(productId, v.size, v.color, v.model, v.suffix, v.delta, v.stock);
    });

    item.reviews.forEach((r: { author: string; rating: number; title: string; comment: string; imageUrl?: string }) => {
      insertReview.run(productId, r.author, r.rating, r.title, r.comment, r.imageUrl || '', 'approved');
    });
  }

  // Coupons
  const insertCoupon = db.prepare(
    'INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, active, expires_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
  );
  insertCoupon.run('WELCOME10', '10% privilege on orders above ₹999', 'percent', 10, 999, 500, '2027-12-31');
  insertCoupon.run('MALABIKA250', 'Flat ₹250 off on orders above ₹1,999', 'flat', 250, 1999, 250, '2027-12-31');
  insertCoupon.run('DURGAPUR15', '15% Bengal Atelier celebratory privilege', 'percent', 15, 1499, 600, '2027-12-31');

  // Banners
  const insertBanner = db.prepare(
    'INSERT INTO banners (title, subtitle, cta_label, cta_link, placement, active, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)'
  );
  insertBanner.run(
    'Complimentary Pan-India Express Shipping above ₹999 · Use WELCOME10',
    'Curated luxury from our Durgapur Atelier',
    'Shop Collection',
    '/shop',
    'promo_bar',
    1
  );
  insertBanner.run(
    'Quiet Luxury for Every Ritual',
    'Botanical hair elixirs, sculpted handbags, and precision smart wearables crafted for the modern Indian woman.',
    'Explore the Collection',
    '/shop',
    'hero',
    2
  );

  // Sample Blog / Journal Posts
  const insertBlog = db.prepare(
    'INSERT INTO blog_posts (title, slug, category, excerpt, content, author, read_time) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insertBlog.run(
    'The Monsoon Hair Ritual: Silicone-Free Frizz Control with Botanical Oils',
    'monsoon-hair-ritual-botanical-oils',
    'Hair Care',
    'Why cold-pressed rosemary and argan oil seal cuticles far better than heavy synthetic silicones in Bengal humidity.',
    'Humidity causes the hair shaft to swell and lift its outer cuticle layer. Applying two warmed drops of cold-pressed rosemary and Moroccan argan serum on damp lengths seals moisture inside without weighing hair down.\n\nPair weekly clarifying washes with a polyphenol-rich colour mask to keep natural and treated strands luminous across seasons.',
    'Ananya Sen, Beauty Editor',
    '4 min read'
  );
  insertBlog.run(
    'Architectural Carryalls: Choosing a Bag That Moves from Desk to Dinner',
    'architectural-carryalls-desk-to-dinner',
    'Style Notes',
    'How structured gussets, pebble-grain finishes, and champagne-gold hardware elevate everyday Indian workwear.',
    'A well-proportioned handbag anchors any silhouette—whether paired with handloom linen sarees or tailored separates. Look for reinforced base studs, dedicated laptop sleeves in totes, and convertible crossbody straps in flap bags.\n\nNeutral shades like obsidian black, espresso monogram, and stone beige deliver maximum versatility year-round.',
    'Ritika Roy, Fashion Director',
    '3 min read'
  );
  insertBlog.run(
    'Restorative Sleep Metrics: Reading Your Smartwatch Beyond Step Counts',
    'restorative-sleep-metrics-smartwatch-guide',
    'Smart Living',
    'Understanding deep sleep, REM cycles, and resting heart rate trends on slim, jewellery-inspired smartwatches.',
    'Modern wellness wearables no longer look like bulky athletic trackers. A 40–41 mm slim bezel smartwatch tracks nocturnal heart rate variability and sleep stages discreetly.\n\nFocus on seven-day rolling averages rather than single-night fluctuations, and pair evening screen wind-down with gentle lavender or sandalwood bath rituals.',
    'Malabika Wellness Desk',
    '5 min read'
  );

  // Site Settings
  const insertSetting = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)');
  insertSetting.run('store_name', 'Malabika Fashion');
  insertSetting.run('store_tagline', 'Curated Luxury Beauty, Handbags & Smart Wearables');
  insertSetting.run('store_email', 'concierge@malabikafashion.in');
  insertSetting.run('store_phone', '+91 343 254 8810');
  insertSetting.run('store_address', '14 Junction Mall Promenade, City Centre, Durgapur, West Bengal 713217, India');
  insertSetting.run('free_shipping_threshold', '999');
  insertSetting.run('standard_shipping_fee', '79');
  insertSetting.run('gst_rate_percent', '12');
  insertSetting.run('cod_enabled', 'true');
  insertSetting.run('seo_home_title', 'Malabika Fashion – Luxury Beauty, Handbags & Smart Wearables');
  insertSetting.run(
    'seo_home_description',
    'Discover Malabika Fashion in Durgapur: curated botanical hair care, structured women’s handbags, and luxury smartwatches with pan-India delivery.'
  );

  // Seed realistic sample orders so Dashboard analytics & Order Tracking work right out of the box
  const sampleOrders = [
    {
      orderNumber: 'MLBK-2026-1041',
      name: 'Sucharita Chatterjee',
      email: 'sucharita.c@example.in',
      phone: '+91 98301 44120',
      address: {
        label: 'Home',
        fullName: 'Sucharita Chatterjee',
        phone: '+91 98301 44120',
        line1: '42B Bidhannagar Sector 2',
        line2: 'Near Sarat Chandra Park',
        city: 'Durgapur',
        state: 'West Bengal',
        postalCode: '713212',
        country: 'India'
      },
      subtotal: 2998,
      discount: 300,
      shipping: 0,
      tax: 324,
      total: 3022,
      coupon: 'WELCOME10',
      method: 'UPI',
      payStatus: 'paid',
      payRef: 'UPI-4091827361',
      status: 'Delivered',
      note: 'Delivered to recipient at Bidhannagar, Durgapur.',
      daysAgo: 5,
      items: [
        { sku: 'B0DEMO0006', qty: 1, variant: 'Large · Espresso & Tan' },
        { sku: 'B0DEMO0010', qty: 1, variant: '40 mm · Blush Pink' }
      ]
    },
    {
      orderNumber: 'MLBK-2026-1042',
      name: 'Nandini Sen',
      email: 'nandini.sen@example.in',
      phone: '+91 94340 81290',
      address: {
        label: 'Office',
        fullName: 'Nandini Sen',
        phone: '+91 94340 81290',
        line1: 'Suite 304, Bengal Ambuja Business Park',
        line2: 'City Centre',
        city: 'Durgapur',
        state: 'West Bengal',
        postalCode: '713216',
        country: 'India'
      },
      subtotal: 1648,
      discount: 0,
      shipping: 0,
      tax: 198,
      total: 1846,
      coupon: '',
      method: 'Razorpay',
      payStatus: 'paid',
      payRef: 'pay_RZP918273MLBK',
      status: 'Shipped',
      note: 'Dispatched from Durgapur Atelier via BlueDart Air (AWB: BD8829104).',
      daysAgo: 2,
      items: [
        { sku: 'B0DEMO0002', qty: 1, variant: 'Medium · Obsidian Black' },
        { sku: 'B0DEMO0001', qty: 1, variant: '50 ml · Amber Glass' }
      ]
    },
    {
      orderNumber: 'MLBK-2026-1043',
      name: 'Arpita Bhattacharya',
      email: 'arpita.b@example.in',
      phone: '+91 98311 72014',
      address: {
        label: 'Home',
        fullName: 'Arpita Bhattacharya',
        phone: '+91 98311 72014',
        line1: '18 Lake Gardens Avenue',
        line2: '',
        city: 'Kolkata',
        state: 'West Bengal',
        postalCode: '700045',
        country: 'India'
      },
      subtotal: 2499,
      discount: 250,
      shipping: 0,
      tax: 270,
      total: 2519,
      coupon: 'MALABIKA250',
      method: 'COD',
      payStatus: 'pending',
      payRef: 'COD-VERIFY',
      status: 'Processing',
      note: 'Quality inspection & silk gift wrap in progress at Durgapur Atelier.',
      daysAgo: 1,
      items: [{ sku: 'B0DEMO0008', qty: 1, variant: '41 mm · Champagne Gold / Taupe' }]
    }
  ];

  const findProductBySku = db.prepare('SELECT id, name, sale_price FROM products WHERE sku = ?');
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address_json, subtotal, discount_amount, shipping_fee, tax_amount,
      total_amount, coupon_code, payment_method, payment_status, payment_reference,
      order_status, tracking_note, created_at
    ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, product_name, sku, variant_label, unit_price, quantity, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const o of sampleOrders) {
    const orderId = insertOrder.run(
      o.orderNumber,
      o.name,
      o.email,
      o.phone,
      JSON.stringify(o.address),
      o.subtotal,
      o.discount,
      o.shipping,
      o.tax,
      o.total,
      o.coupon,
      o.method,
      o.payStatus,
      o.payRef,
      o.status,
      o.note,
      `-${o.daysAgo} days`
    ).lastInsertRowid as number;

    for (const item of o.items) {
      const prod = findProductBySku.get(item.sku) as { id: number; name: string; sale_price: number } | undefined;
      if (prod) {
        insertOrderItem.run(
          orderId,
          prod.id,
          prod.name,
          item.sku,
          item.variant,
          prod.sale_price,
          item.qty,
          prod.sale_price * item.qty
        );
      }
    }
  }

  // Add a sample newsletter subscriber & email log
  db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run('concierge-vip@example.in');
  db.prepare(
    'INSERT INTO email_logs (recipient_email, subject, body_summary, order_number) VALUES (?, ?, ?, ?)'
  ).run(
    'nandini.sen@example.in',
    'Order MLBK-2026-1042 Dispatched — Malabika Fashion',
    'Your order containing Elegant Black Women’s Handbag and Herbal Nourishing Hair Serum has shipped via BlueDart Air.',
    'MLBK-2026-1042'
  );
  // Ensure crypto import is used cleanly
  void crypto.randomBytes(1);
}
