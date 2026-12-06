import React, { useState } from 'react';
import turtleArt from '../src/assets/images/symbol_turtle_jackpot_1796571151467.jpg';
import medicineWheelArt from '../src/assets/images/symbol_medicine_wheel_1796571151654.jpg';
import dreamcatcherArt from '../src/assets/images/symbol_dreamcatcher_gem_1796571152262.jpg';
import coyoteArt from '../src/assets/images/symbol_coyote_wild_1796571151063.jpg';
import nanabozhoArt from '../src/assets/images/symbol_nanabozho_scatter_1796571150693.jpg';
import backdropArt from '../src/assets/images/mountain_fortune_backdrop_1796571150334.jpg';

export const GAME_BACKDROP_URL = backdropArt;

export const SYMBOL_ART_URLS = {
  turtle: turtleArt,
  medicineWheel: medicineWheelArt,
  dreamcatcher: dreamcatcherArt,
  coyote: coyoteArt,
  nanabozho: nanabozhoArt,
} as const;

interface ArtTileProps {
  src: string;
  alt: string;
  fallback: React.ReactNode;
  className?: string;
}

export const IllustratedArtBadge: React.FC<ArtTileProps> = ({
  src,
  alt,
  fallback,
  className = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <>{fallback}</>;
  }

  return (
    <div className={`${className} overflow-hidden rounded-lg relative bg-[#0c141d]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-[1.06] select-none pointer-events-none"
      />
    </div>
  );
};
