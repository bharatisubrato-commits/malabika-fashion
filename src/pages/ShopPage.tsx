import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatINR } from '../lib/api';
import type { Product } from '../types';

export function ShopPage({ initialCategory = 'all', initialSearch = '' }: { initialCategory?: string; initialSearch?: string }) {
  const { categories, navigate, updateSeo } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [search, setSearch] = useState(initialSearch);
  const [maxPrice, setMaxPrice] = useState<number>(4000);
  const [sort, setSort] = useState<string>('featured');

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    const activeCatObj = categories.find((c) => c.slug === selectedCategory);
    const title = initialSearch
      ? `Search: "${initialSearch}" | Malabika Fashion`
      : activeCatObj
      ? `${activeCatObj.name} | Malabika Fashion`
      : 'Shop All Luxury Beauty, Handbags & Smartwatches | Malabika Fashion';

    updateSeo(
      title,
      activeCatObj?.description ||
        'Explore our complete luxury collection of herbal hair care, Lavie handbags, smartwatches, and botanical beauty.',
      null
    );
  }, [selectedCategory, initialSearch, categories, updateSeo]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'all') params.set('category', selectedCategory);
    if (search.trim()) params.set('search', search.trim());
    if (maxPrice < 4000) params.set('maxPrice', String(maxPrice));
    params.set('sort', sort);

    apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setProducts(res.products);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, search, maxPrice, sort]);

  const activeCategory = categories.find((c) => c.slug === selectedCategory);
  const topCategories = categories.filter((c) => c.parent_id === null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Page Heading */}
      <div className="pb-8 border-b border-[#E6DFC5] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-[#B91C1C]">
            {initialSearch ? 'Search Results' : activeCategory ? 'Department' : 'Complete Catalog'}
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#14532D] mt-1">
            {initialSearch
              ? `Results for “${initialSearch}”`
              : activeCategory
              ? activeCategory.name
              : 'All Collections'}
          </h1>
          {activeCategory?.description && (
            <p className="text-sm text-[#374151] mt-2 max-w-2xl">{activeCategory.description}</p>
          )}
        </div>
        <p className="text-xs text-[#15803D] font-medium tabular-nums">
          Showing {products.length} {products.length === 1 ? 'piece' : 'pieces'}
        </p>
      </div>

      {/* Filter & Sort Bar */}
      <div className="py-6 border-b border-[#E6DFC5] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Category Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              navigate('/shop');
            }}
            className={`px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-[#B91C1C] border-[#B91C1C] text-[#FFFDF5]'
                : 'bg-white border-[#E6DFC5] text-[#14532D] hover:border-[#15803D]'
            }`}
          >
            All
          </button>
          {topCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                navigate(`/category/${cat.slug}`);
              }}
              className={`px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.slug
                  ? 'bg-[#B91C1C] border-[#B91C1C] text-[#FFFDF5]'
                  : 'bg-white border-[#E6DFC5] text-[#14532D] hover:border-[#15803D]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search, Price Filter & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-[#15803D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by keyword or SKU"
              className="w-full pl-8 pr-3 py-2 bg-white border border-[#E6DFC5] text-xs text-[#14532D] focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center gap-2 bg-[#FEF9E7] border border-[#EAB308] px-3 py-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B91C1C]" />
            <label htmlFor="price-cap" className="text-xs text-[#14532D] font-medium whitespace-nowrap tabular-nums">
              Up to {formatINR(maxPrice)}
            </label>
            <input
              id="price-cap"
              type="range"
              min={300}
              max={4000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-24 accent-[#B91C1C]"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-white border border-[#E6DFC5] px-3 py-2 text-xs font-semibold text-[#14532D] focus:outline-none focus:border-[#15803D]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popularity">Sort: Popularity & Rating</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-[#FEF9E7] border border-[#E6DFC5] h-96 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#E6DFC5] mt-8">
          <p className="font-display text-2xl text-[#14532D]">No matching pieces found</p>
          <p className="text-sm text-[#4B5563] mt-2">Try adjusting your price cap, keyword, or category filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setMaxPrice(4000);
              setSelectedCategory('all');
              navigate('/shop');
            }}
            className="mt-5 px-6 py-2.5 bg-[#B91C1C] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
