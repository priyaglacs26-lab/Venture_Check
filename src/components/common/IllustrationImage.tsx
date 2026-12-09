import React, { useState } from 'react';

interface IllustrationImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
  fallbackBgClassName?: string;
}

export function IllustrationImage({
  src,
  alt,
  className = '',
  fallbackIcon,
  fallbackBgClassName = 'bg-[#EEF2FF] text-[#4338CA]',
}: IllustrationImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center ${fallbackBgClassName} ${className}`}
      >
        {fallbackIcon}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
