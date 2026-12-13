import { Menu, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { PageId } from '../types/portfolio';
import { ThemeTokens } from '../utils/themeTokens';

interface NavbarProps {
  artistName: string;
  activePage: PageId;
  theme: ThemeTokens;
  onNavigate: (page: PageId) => void;
  onOpenEditor?: () => void;
}

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'bio', label: 'BIO' },
  { id: 'works', label: 'WORKS' },
  { id: 'resume', label: 'RESUME' },
  { id: 'contact', label: 'CONNECT' }
];

export function Navbar({
  artistName,
  activePage,
  theme,
  onNavigate,
  onOpenEditor
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isHome = activePage === 'home';

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      className={
        isHome
          ? 'fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/75 via-black/35 to-transparent'
          : `sticky top-0 z-40 ${theme.headerBg} backdrop-blur-sm border-b ${theme.divider}`
      }
    >
      <div className="max-w-[1260px] mx-auto px-6 md:px-12 h-20 flex items-center justify-between gap-6">
        {/* Top-left ALL CAPS geometric display wordmark redirecting to Home */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className={`font-[family-name:var(--font-display)] text-[25px] font-normal uppercase tracking-[0.24em] transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
            isHome ? 'text-white hover:opacity-75' : `${theme.textPrimary} hover:opacity-75`
          }`}
        >
          {artistName}
        </button>

        {/* Right ALL CAPS Navigation: BIO, WORKS, RESUME, CONNECT + Editor trigger in preview */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8 lg:gap-9">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`font-[family-name:var(--font-display)] text-[20px] font-normal uppercase tracking-[0.22em] whitespace-nowrap shrink-0 cursor-pointer transition-colors py-1 border-b-[1.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                  isHome
                    ? 'text-white/85 border-transparent hover:text-white hover:border-white/70'
                    : isActive
                    ? 'text-white border-white'
                    : 'text-[#868C96] border-transparent hover:text-[#F0F1F3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {onOpenEditor && (
            <button
              type="button"
              onClick={onOpenEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-[family-name:var(--font-display)] uppercase tracking-[0.16em] text-white bg-white/10 hover:bg-white/20 border border-white/25 hover:border-white/50 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit Portfolio</span>
            </button>
          )}
        </nav>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
          {onOpenEditor && (
            <button
              type="button"
              onClick={onOpenEditor}
              aria-label="Edit Portfolio"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-[family-name:var(--font-display)] uppercase tracking-[0.14em] text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-sm cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="p-2.5 text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden px-6 py-5 space-y-2 border-t border-[#2A2C30] bg-[#151515]/95 text-white">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`block w-full text-left font-[family-name:var(--font-display)] text-sm tracking-[0.22em] uppercase py-3 border-b border-[#24262A] cursor-pointer ${
                  isActive ? 'text-white font-medium' : 'text-[#9EA4AE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {onOpenEditor && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenEditor();
              }}
              className="flex items-center gap-2 w-full text-left font-[family-name:var(--font-display)] text-sm tracking-[0.2em] uppercase py-3 text-[#9CB6D1] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Portfolio</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
