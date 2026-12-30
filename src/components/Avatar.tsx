import { useState } from 'react';

interface AvatarProps {
  name: string;
  src: string;
  className?: string;
}

export function Avatar({ name, src, className = 'size-9 text-sm' }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-soft font-semibold text-muted ${className}`}
    >
      {(name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}
