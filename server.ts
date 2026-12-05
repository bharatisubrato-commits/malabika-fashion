import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { seedDatabase } from './db/seed.ts';
import { db } from './server/db.ts';
import { apiRouter } from './server/routes.ts';

async function startServer() {
  seedDatabase();

  const app = express();
  const PORT = 3000;

  app.set('trust proxy', true);

  // Configure Helmet while permitting AI Studio iframe preview and inline Google Fonts/scripts
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false,
    })
  );

  app.use(express.json({ limit: '5mb' }));

  // Mount API routes
  app.use('/api', apiRouter);

  // Dynamic SEO Sitemap
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticPaths = [
      '/',
      '/shop',
      '/track-order',
      '/about',
      '/contact',
      '/faq',
      '/blog',
      '/privacy-policy',
      '/terms',
      '/shipping-policy',
      '/return-refund-policy',
    ];
    const categories = db.prepare('SELECT slug FROM categories').all() as Array<{ slug: string }>;
    const products = db.prepare("SELECT slug, updated_at FROM products WHERE status = 'active'").all() as Array<{
      slug: string;
      updated_at: string;
    }>;
    const posts = db.prepare('SELECT slug FROM blog_posts').all() as Array<{ slug: string }>;

    const urls = [
      ...staticPaths.map((p) => `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`),
      ...categories.map((c) => `<url><loc>${baseUrl}/category/${c.slug}</loc><changefreq>weekly</changefreq></url>`),
      ...products.map(
        (p) =>
          `<url><loc>${baseUrl}/product/${p.slug}</loc><lastmod>${p.updated_at.slice(0, 10)}</lastmod><changefreq>daily</changefreq></url>`
      ),
      ...posts.map((b) => `<url><loc>${baseUrl}/blog/${b.slug}</loc><changefreq>monthly</changefreq></url>`),
    ].join('\n');

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
    );
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Malabika Fashion server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Malabika Fashion server:', err);
  process.exit(1);
});
