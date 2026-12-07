import { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  accentColor?: string;
  className?: string;
  iconSize?: number;
}

export function CoverArt({
  src,
  alt,
  accentColor = '#FFCC00',
  className = '',
  iconSize = 24,
}: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-[#181B24] ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, ${accentColor}38, transparent 65%), linear-gradient(135deg, #1A1D27 0%, #0F1117 100%)`,
        }}
        aria-label={alt}
      >
        <Disc3 size={iconSize} className="text-white/50" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-[#181B24] ${className}`}
    />
  );
}
