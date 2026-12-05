import { Heart, Plus, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImage = product.images[0]?.url || `studio://${product.slug}`;
  const discountPct =
    product.mrp > product.sale_price
      ? Math.round(((product.mrp - product.sale_price) / product.mrp) * 100)
      : 0;

  return (
    <article className="group flex flex-col bg-white border border-[#E6DFC5] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#15803D] hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FEF9E7]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-[#14532D]"
          aria-label={`View ${product.name}`}
        >
          <ProductVisual
            url={primaryImage}
            alt={product.name}
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-10 h-10 flex items-center justify-center border transition-colors ${
            isWishlisted
              ? 'bg-[#14532D] border-[#14532D] text-[#FEF08A]'
              : 'bg-[#FFFDF5]/95 border-[#E6DFC5] text-[#14532D] hover:border-[#B91C1C] hover:text-[#B91C1C]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => addToCart(product)}
          className="absolute bottom-3 right-3 px-3.5 py-2 bg-[#B91C1C] text-[#FFFDF5] text-xs font-semibold flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:bg-[#14532D] whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-[#FEF08A]" />
          Add to Bag
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#15803D]">
            <span className="truncate font-medium">{product.category_name || product.subcategory}</span>
            <span className="flex items-center gap-1 tabular-nums shrink-0 text-[#14532D] font-medium">
              <Star className="w-3 h-3 fill-[#EAB308] text-[#CA8A04]" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className="mt-1.5 text-left text-[15px] font-semibold text-[#14532D] leading-snug hover:text-[#B91C1C] transition-colors line-clamp-2"
          >
            {product.name}
          </button>

          <p className="mt-1.5 text-xs text-[#374151] leading-relaxed line-clamp-2">
            {product.description}
          </p>
        </div>

        <div className="flex items-baseline justify-between pt-2 border-t border-[#FEF3C7]">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-bold text-[#14532D]">{formatINR(product.sale_price)}</span>
            {product.mrp > product.sale_price && (
              <span className="text-xs text-[#78716C] line-through">{formatINR(product.mrp)}</span>
            )}
          </div>
          {discountPct > 0 && (
            <span className="text-xs font-semibold text-[#B91C1C] tabular-nums">{discountPct}% off</span>
          )}
        </div>
      </div>
    </article>
  );
}
