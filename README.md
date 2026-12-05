# Malabika Fashion — Luxury Beauty, Handbags & Smart Wearables

Full-stack e-commerce storefront and role-based Admin Management Console for **Malabika Fashion** (14 Junction Mall Promenade, City Centre, Durgapur, West Bengal 713217, India).

## Architecture
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, custom SPA router with dynamic SEO `<title>`, meta tags, and Schema.org JSON-LD.
- **Backend**: Node.js + Express (`server.ts`, `server/routes.ts`, `server/auth.ts`) with Helmet security headers, Zod request validation, scrypt password hashing, Bearer JWT auth, and CSRF header checks.
- **Database**: Relational SQLite (`better-sqlite3`) initialized from `db/schema.sql` and seeded via `db/seed.ts` with all 11 products, categories, subcategories, variants, coupons, blog articles, and sample tracking orders.
- **SEO**: Dynamic `/sitemap.xml`, `/robots.txt`, clean product/category URLs, and structured JSON-LD markup.

## Local Setup & Running
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (optional overrides in `.env` or AI Studio Secrets):
   - `ADMIN_PASSCODE` — Optional server-side admin passcode. If omitted, visit `/admin` to claim the one-time first-run administrator account.
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Optional live Razorpay payment gateway credentials.
3. Run development server (Express + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
4. Build and run production bundle:
   ```bash
   npm run build
   npm run start
   ```

## Sample Storefront Codes
- **Promo Codes**: `WELCOME10` (10% off above ₹999), `MALABIKA250` (₹250 off above ₹1,999), `DURGAPUR15` (15% off above ₹1,499)
- **Sample Order Tracking**: Order `MLBK-2026-1042` with email `nandini.sen@example.in`
