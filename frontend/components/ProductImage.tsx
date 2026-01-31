'use client';

import Image from 'next/image';
import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
}

export default function ProductImage({ src, alt, className = '', fill = false }: ProductImageProps) {
  const [imgSrc, setImgSrc] = useState(src);
  const [hasError, setHasError] = useState(false);

  const fallbackImage = 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=300&fit=crop&auto=format';

  const handleError = () => {
    if (!hasError) {
      setHasError(true);
      setImgSrc(fallbackImage);
    }
  };

  if (fill) {
    return (
      <Image
        src={imgSrc || fallbackImage}
        alt={alt}
        fill
        className={`object-cover ${className}`}
        onError={handleError}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      />
    );
  }

  return (
    <Image
      src={imgSrc || fallbackImage}
      alt={alt}
      width={400}
      height={300}
      className={`object-cover ${className}`}
      onError={handleError}
    />
  );
}