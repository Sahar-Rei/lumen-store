import { ImageOff } from 'lucide-react';
import { useState } from 'react';

export function ProductImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const broken = !src || failedSrc === src;

  return (
    <div className={`flex items-center justify-center overflow-hidden rounded-lg bg-surface ${className}`}>
      {broken ? (
        <ImageOff className="size-1/3 max-h-8 text-zinc-300" aria-label={alt || 'No image'} />
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="size-full object-contain"
        />
      )}
    </div>
  );
}
