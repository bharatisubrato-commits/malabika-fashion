import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface ProductVisualProps {
  url: string;
  alt: string;
  className?: string;
}

const STUDIO_IMAGE_MAP: Record<string, string> = {
  'studio://herbal-nourishing-hair-serum': '/src/assets/images/product_hair_serum_1796476817966.jpg',
  'studio://elegant-black-womens-handbag': '/src/assets/images/product_black_handbag_1796476818929.jpg',
  'studio://loreal-hair-colour-shampoo-mask-set': '/src/assets/images/product_loreal_colour_care_1796476818533.jpg',
  'studio://product-04-loreal-professional-kit': '/src/assets/images/loreal_professional_kit_1796478410063.jpg',
  'studio://loreal-professional-hair-care-kit': '/src/assets/images/loreal_professional_kit_1796478410063.jpg',
  'studio://product-05-lavie-broxa': '/src/assets/images/lavie_broxa_handbag_1796478412920.jpg',
  'studio://lavie-broxa-flap-handbag': '/src/assets/images/lavie_broxa_handbag_1796478412920.jpg',
  'studio://lavie-large-monogram-tote-bag': '/src/assets/images/product_lavie_large_tote_1796476822602.jpg',
  'studio://product-07-lavie-classic-tote': '/src/assets/images/lavie_classic_tote_1796478411056.jpg',
  'studio://lavie-classic-tote-handbag': '/src/assets/images/lavie_classic_tote_1796478411056.jpg',
  'studio://premium-smartwatch-with-sleep-tracking': '/src/assets/images/product_premium_smartwatch_1796476822635.jpg',
  'studio://product-09-herbal-soap': '/src/assets/images/botanical_herbal_soap_1796478411498.jpg',
  'studio://botanical-herbal-soap-set': '/src/assets/images/botanical_herbal_soap_1796478411498.jpg',
  'studio://product-10-pink-tft-smartwatch': '/src/assets/images/pink_tft_smartwatch_1796478412127.jpg',
  'studio://womens-luxury-tft-smartwatch-pink-strap': '/src/assets/images/pink_tft_smartwatch_1796478412127.jpg',
  'studio://product-11-womens-trimmer': '/src/assets/images/womens_beauty_trimmer_1796478410304.jpg',
  'studio://womens-electric-beauty-hair-trimmer': '/src/assets/images/womens_beauty_trimmer_1796478410304.jpg',
};

export function ProductVisual({ url, alt, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const resolvedUrl = STUDIO_IMAGE_MAP[url] || url;

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUrl]);

  const isSafeUrl =
    resolvedUrl.startsWith('/src/assets/') ||
    resolvedUrl.startsWith('data:image/') ||
    resolvedUrl.startsWith('https://') ||
    resolvedUrl.startsWith('http://');

  if (!resolvedUrl.startsWith('studio://') && isSafeUrl && !imgFailed) {
    return (
      <img
        key={resolvedUrl}
        src={resolvedUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`w-full h-full relative overflow-hidden bg-gradient-to-br from-[#FFFDF5] via-[#FEF9E7] to-[#FEF3C7] flex flex-col items-center justify-center px-6 text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-full border-2 border-[#EAB308] bg-[#14532D] flex items-center justify-center mb-3 text-[#FACC15]">
        <Sparkles className="w-5 h-5" />
      </div>
      <p className="font-display text-lg text-[#14532D] max-w-[200px] leading-snug">{alt}</p>
      <p className="text-xs text-[#B91C1C] font-medium mt-1 tracking-wide">Malabika Atelier</p>
    </div>
  );
}
