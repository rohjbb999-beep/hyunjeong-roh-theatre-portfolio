import { Fragment, ReactNode } from 'react';
import { PortfolioData } from '../types/portfolio';
import { ThemeTokens } from '../utils/themeTokens';

interface BioPageProps {
  data: PortfolioData;
  theme: ThemeTokens;
}

const PLAY_TITLES = [
  'A Mountain Becomes a Killer Whale at Night',
  'Mountain Becomes a Killer Whale at Night',
  'What If If Only',
  'Seven Buttons',
  'Shim-Cheong',
  'It’s Coming',
  "It's Coming"
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderPlainWithPlayItalics(segment: string, keyPrefix: string): ReactNode[] {
  const pattern = new RegExp(`(${PLAY_TITLES.map(escapeRegex).join('|')})`, 'g');
  const parts = segment.split(pattern);

  return parts.map((part, idx) => {
    if (!part) return null;
    const isPlayTitle = PLAY_TITLES.includes(part);
    if (isPlayTitle) {
      return (
        <em key={`${keyPrefix}-play-${idx}`} className="italic">
          {part}
        </em>
      );
    }
    return <Fragment key={`${keyPrefix}-txt-${idx}`}>{part}</Fragment>;
  });
}

function renderFormattedBioText(text: string): ReactNode[] {
  // Support both explicit *title* syntax and automatic italicization of listed play titles
  const markdownParts = text.split(/(\*[^*]+\*)/g);

  return markdownParts.map((part, idx) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={`md-${idx}`} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={`seg-${idx}`}>{renderPlainWithPlayItalics(part, `seg-${idx}`)}</Fragment>;
  });
}

export function BioPage({ data, theme }: BioPageProps) {
  return (
    <section className="py-6 md:py-12 max-w-[1120px] mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16 items-start">
        {/* Left Column: Larger Vertical Portrait (taller than wide, no caption) */}
        <div className="md:col-span-5">
          <div className="aspect-[3/4] w-full bg-[#1C1D1F] overflow-hidden">
            <img
              src={data.portraitUrl}
              alt={`${data.name} portrait`}
              referrerPolicy="no-referrer"
              className={`w-full h-full transition-transform duration-150 ${
                data.portraitFit === 'contain' ? 'object-contain' : 'object-cover'
              }`}
              style={{
                objectPosition: `${data.portraitPosX ?? 50}% ${data.portraitPosY ?? 50}%`,
                transform: `scale(${data.portraitZoom ?? 1})`,
                transformOrigin: `${data.portraitPosX ?? 50}% ${data.portraitPosY ?? 50}%`
              }}
            />
          </div>
        </div>

        {/* Right Column: Top-aligned flush with photo top edge, unified Manrope typography */}
        <div className="md:col-span-7 space-y-6">
          <p
            className={`font-sans font-semibold text-[16px] leading-[24.49px] text-left tracking-[-0.01em] -mt-[2px] ${theme.textPrimary}`}
          >
            {renderFormattedBioText(data.bioLead)}
          </p>

          <div className="space-y-5 font-sans font-normal text-[15px] leading-[1.82] text-[#B8BEC7] max-w-[611px] w-full">
            {data.bioParagraphs.map((paragraph, index) => (
              <p key={index} className="w-full">
                {renderFormattedBioText(paragraph)}
              </p>
            ))}
          </div>

          {data.showUpcoming && data.upcomingText.trim() && (
            <div className={`pt-8 space-y-3 border-t ${theme.divider}`}>
              <h2
                className={`font-[family-name:var(--font-display)] text-xs font-medium tracking-[0.2em] uppercase ${theme.accentText}`}
              >
                {data.upcomingHeading}
              </h2>
              <p className="font-sans text-[15px] leading-[1.82] text-[#B8BEC7] max-w-[611px] w-full">
                {renderFormattedBioText(data.upcomingText)}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
