import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SlideFocalPosition } from '../types/portfolio';

interface HomePageProps {
  images: string[];
  positions?: SlideFocalPosition[];
  artistName: string;
}

const POSITION_CLASS: Record<SlideFocalPosition, string> = {
  left: 'object-left lg:object-center',
  center: 'object-center',
  right: 'object-right lg:object-center'
};

export function HomePage({ images, positions, artistName }: HomePageProps) {
  const validSlides = images
    .map((src, idx) => ({
      src,
      pos: positions?.[idx] || 'left'
    }))
    .filter((item) => Boolean(item.src && item.src.trim()));
  const [currentIndex, setCurrentIndex] = useState(0);
  const safeIndex = currentIndex >= validSlides.length ? 0 : currentIndex;

  useEffect(() => {
    if (validSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % validSlides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [validSlides.length]);

  const goPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + validSlides.length) % validSlides.length);
  };

  const goNext = () => {
    setCurrentIndex((prev) => (prev + 1) % validSlides.length);
  };

  if (validSlides.length === 0) {
    return <div className="h-[100dvh] w-full bg-[#111110]" />;
  }

  return (
    <section
      aria-label={`${artistName} stage photography slideshow`}
      className="relative w-full h-[100dvh] min-h-[540px] bg-[#0B0B0A] overflow-hidden group select-none"
    >
      {validSlides.map((slide, idx) => {
        const isActive = idx === safeIndex;
        const posClass = POSITION_CLASS[slide.pos] || 'object-left lg:object-center';
        return (
          <div
            key={`${slide.src}-${idx}`}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            <img
              src={slide.src}
              alt={`${artistName} stage production ${idx + 1}`}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${posClass}`}
            />
          </div>
        );
      })}

      {/* Subtle Hover Navigation Controls */}
      {validSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous stage photograph"
            className="absolute left-4 md:left-7 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/35 text-white/85 hover:bg-black/60 hover:text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next stage photograph"
            className="absolute right-4 md:right-7 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/35 text-white/85 hover:bg-black/60 hover:text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Subtle Bottom Slide Indicator Bars */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
            {validSlides.map((_, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`View slide ${idx + 1}`}
                  className={`h-[2px] transition-all duration-300 cursor-pointer ${
                    active ? 'w-8 bg-white' : 'w-4 bg-white/40 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
