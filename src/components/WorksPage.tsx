import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Newspaper,
  Pencil,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { WorkAttachment, WorkCategory, WorkItem } from '../types/portfolio';
import { ThemeTokens } from '../utils/themeTokens';
import { PdfCanvasViewer } from './PdfCanvasViewer';

interface WorksPageProps {
  works: WorkItem[];
  selectedWork: WorkItem | null;
  theme: ThemeTokens;
  onSelectWork: (work: WorkItem | null) => void;
  onEditWork?: (workId: string) => void;
}

const CATEGORIES: ('All' | WorkCategory)[] = ['All', 'Directing', 'Devised', 'Additional'];

export function ArchivalPlate({ work }: { work: WorkItem }) {
  return (
    <div className="w-full h-full bg-[#1C1E22] text-[#ECEEF2] p-6 flex flex-col justify-between relative overflow-hidden">
      <svg
        viewBox="0 0 320 240"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        aria-hidden="true"
      >
        <rect
          x="24"
          y="24"
          width="272"
          height="192"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle
          cx="160"
          cy="120"
          r="56"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line x1="24" y1="120" x2="296" y2="120" stroke="currentColor" strokeWidth="0.75" />
        <line x1="160" y1="24" x2="160" y2="216" stroke="currentColor" strokeWidth="0.75" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] uppercase text-[#9CB6D1]">
        <span>
          {work.role}
          {work.director ? ` (${work.director})` : ''}
        </span>
        <span className="shrink-0">{work.venue}</span>
      </div>

      <div className="relative z-10 space-y-1 text-left">
        <p className="font-[family-name:var(--font-display)] font-normal tracking-[0.06em] uppercase text-base leading-snug text-white">
          {work.title}
        </p>
        <p className="font-sans text-xs text-[#9EA4AE]">{work.playwright}</p>
      </div>
    </div>
  );
}

export function WorksPage({
  works,
  selectedWork,
  theme,
  onSelectWork,
  onEditWork
}: WorksPageProps) {
  const [filter, setFilter] = useState<'All' | WorkCategory>('All');
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const filteredWorks =
    filter === 'All' ? works : works.filter((work) => work.category === filter);

  return (
    <section className="py-6 md:py-10 space-y-12">
      {/* Clean ALL CAPS Minimal Discipline Filter */}
      <div className="flex flex-wrap items-center justify-center gap-7 md:gap-10">
        {CATEGORIES.map((category) => {
          const active = filter === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setFilter(category)}
              className={`font-[family-name:var(--font-display)] text-[12px] tracking-[0.22em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-1 border-b-[1.5px] ${
                active
                  ? 'text-white border-white'
                  : 'text-[#868C96] border-transparent hover:text-[#ECEEF2]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* 3-Column Clean Production Grid with Uppercase Centered Titles Only */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
        {filteredWorks.map((work) => {
          const thumbSrc = work.galleryImages?.[0] || work.imageUrl;
          const isThumbBroken = Boolean(thumbSrc && brokenThumbs[thumbSrc]);
          return (
            <button
              key={work.id}
              type="button"
              onClick={() => onSelectWork(work)}
              className="group text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <div className="aspect-[4/3] w-full bg-[#111214] overflow-hidden flex items-center justify-center relative">
                {work.isArchivalPlate || !thumbSrc || isThumbBroken ? (
                  <>
                    <ArchivalPlate work={work} />
                    {isThumbBroken && import.meta.env.DEV && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[10px] font-mono bg-amber-500/90 text-[#111214] rounded-sm">
                        Photo missing — re-upload
                      </span>
                    )}
                  </>
                ) : (
                  <img
                    src={thumbSrc}
                    alt={`${work.title} stage photograph`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenThumbs((prev) => ({ ...prev, [thumbSrc]: true }))
                    }
                    className="w-full h-full object-contain transition-opacity duration-300 group-hover:opacity-90"
                  />
                )}
              </div>
              <h2 className="pt-4 font-[family-name:var(--font-display)] font-normal text-[12.5px] tracking-[0.22em] uppercase leading-snug text-[#C2C6CE] group-hover:text-white transition-colors">
                {work.title}
              </h2>
            </button>
          );
        })}
      </div>

      {filteredWorks.length === 0 && (
        <div
          className={`py-16 text-center text-sm ${theme.textMuted} border ${theme.border} rounded-lg`}
        >
          No works listed under this category yet.
        </div>
      )}

      {/* Expanded Production Dossier Modal */}
      {selectedWork && (
        <WorkLightboxModal
          work={selectedWork}
          works={works}
          theme={theme}
          onClose={() => onSelectWork(null)}
          onSelect={onSelectWork}
          onEditWork={onEditWork}
        />
      )}
    </section>
  );
}

function WorkLightboxModal({
  work,
  works,
  theme,
  onClose,
  onSelect,
  onEditWork
}: {
  work: WorkItem;
  works: WorkItem[];
  theme: ThemeTokens;
  onClose: () => void;
  onSelect: (w: WorkItem) => void;
  onEditWork?: (workId: string) => void;
}) {
  const currentIndex = works.findIndex((w) => w.id === work.id);
  const photos =
    work.galleryImages && work.galleryImages.length > 0
      ? work.galleryImages
      : work.imageUrl
      ? [work.imageUrl]
      : [];
  const [photoIndex, setPhotoIndex] = useState(0);
  const [previewAttachment, setPreviewAttachment] = useState<WorkAttachment | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setPhotoIndex(0);
    setPreviewAttachment(null);
  }, [work.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewAttachment) {
          setPreviewAttachment(null);
        } else {
          onClose();
        }
        return;
      }
      if (previewAttachment) return;
      if (e.key === 'ArrowRight' && currentIndex < works.length - 1) {
        onSelect(works[currentIndex + 1]);
      }
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onSelect(works[currentIndex - 1]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, works, onClose, onSelect, previewAttachment]);

  const validPressLinks = (work.pressLinks || []).filter((p) => p.url.trim().length > 0);
  const activePhotoSrc = photos[photoIndex] || '';
  const isActivePhotoBroken = Boolean(activePhotoSrc && brokenPhotos[activePhotoSrc]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={work.title}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className={`${theme.surfaceBg} max-w-[1360px] w-full max-h-[92vh] overflow-y-auto grid grid-cols-1 lg:grid-cols-12 shadow-2xl border ${theme.border}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Media Column: Fixed-Height Uncropped Multi-Photo Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-0 lg:self-start bg-[#0B0C0E] flex flex-col justify-between">
          <div className="relative w-full h-[320px] sm:h-[440px] lg:h-[580px] flex items-center justify-center p-3 md:p-6">
            {photos.length === 0 || work.isArchivalPlate ? (
              <div className="w-full h-full">
                <ArchivalPlate work={work} />
              </div>
            ) : (
              <>
                {isActivePhotoBroken ? (
                  <div className="w-full h-full relative">
                    <ArchivalPlate work={work} />
                    {import.meta.env.DEV && (
                      <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center p-6 text-center gap-2">
                        <p className="text-xs text-amber-300 font-medium">
                          Photo file not found on server ({photoIndex + 1} / {photos.length})
                        </p>
                        <p className="text-[11px] text-[#C2C6CE]">
                          Click the pencil icon in the top-right to re-upload photos for this work.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <img
                    src={activePhotoSrc}
                    alt={`${work.title} photo ${photoIndex + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenPhotos((prev) => ({ ...prev, [activePhotoSrc]: true }))
                    }
                    className="max-w-full max-h-full w-auto h-auto object-contain select-none"
                  />
                )}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                      }
                      aria-label="Previous photo"
                      className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/65 text-white hover:bg-black/90 border border-white/15 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoIndex((prev) => (prev + 1) % photos.length)}
                      aria-label="Next photo"
                      className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/65 text-white hover:bg-black/90 border border-white/15 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <span className="absolute bottom-2.5 right-3 px-2 py-0.5 bg-black/70 text-[11px] font-mono tabular-nums text-[#C2C6CE] rounded-sm pointer-events-none">
                      {photoIndex + 1} / {photos.length}
                    </span>
                  </>
                )}
              </>
            )}
          </div>

          {/* Photo Credit / Copyright */}
          {work.photoCredit?.trim() && (
            <div className="px-4 py-2 bg-[#121315] border-t border-[#24262A] text-[11px] text-[#9EA4AE] text-right">
              {work.photoCredit}
            </div>
          )}

          {/* Photo Thumbnail Strip */}
          {photos.length > 1 && (
            <div className="flex items-center gap-2 p-3 bg-[#121315] border-t border-[#24262A] overflow-x-auto">
              {photos.map((src, idx) => (
                <button
                  key={`${src.slice(0, 32)}-${idx}`}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className={`w-16 h-12 shrink-0 overflow-hidden border bg-[#0B0C0E] transition-opacity cursor-pointer ${
                    idx === photoIndex
                      ? 'border-white opacity-100'
                      : 'border-transparent opacity-50 hover:opacity-85'
                  }`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Performance Information Column */}
        <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-between space-y-6 text-left">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={`font-mono text-[11px] uppercase tracking-[0.14em] ${theme.accentText}`}>
                  {work.category}
                </p>
                <h2
                  className={`font-[family-name:var(--font-display)] text-2xl font-normal uppercase tracking-[0.08em] mt-1 ${theme.textPrimary}`}
                >
                  {work.title}
                </h2>
                {work.playwright && (
                  <p className={`font-sans text-sm mt-0.5 ${theme.textSecondary}`}>
                    {work.playwright}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {onEditWork && (
                  <button
                    type="button"
                    onClick={() => onEditWork(work.id)}
                    title="Edit this work"
                    className={`p-2 ${theme.textMuted} hover:${theme.textPrimary} rounded-md transition-colors cursor-pointer`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close production details"
                  className={`p-2 ${theme.textMuted} hover:${theme.textPrimary} rounded-md transition-colors cursor-pointer`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Divided performance metadata with optional director */}
            <div className={`border-y ${theme.divider} py-3.5 space-y-1`}>
              <p className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs ${theme.textPrimary}`}>
                <span>{work.role}</span>
                {work.director?.trim() && (
                  <span className={theme.textSecondary}>({work.director.trim()})</span>
                )}
                {(work.venue || work.location) && (
                  <>
                    <span className={theme.textMuted} aria-hidden="true">/</span>
                    <span className={theme.textSecondary}>
                      {work.venue}
                      {work.location ? `, ${work.location}` : ''}
                    </span>
                  </>
                )}
                {work.year && (
                  <>
                    <span className={theme.textMuted} aria-hidden="true">/</span>
                    <span className={`tabular-nums ${theme.textSecondary}`}>{work.year}</span>
                  </>
                )}
              </p>
            </div>

            {(() => {
              const teamList =
                work.productionTeamCredits !== undefined
                  ? work.productionTeamCredits
                  : work.credits || [];
              const castList = work.castCredits || [];
              const hasTeam = teamList.some((line) => line.trim().length > 0);
              const hasCast = castList.some((line) => line.trim().length > 0);

              if (!hasTeam && !hasCast) return null;

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                  {hasTeam && (
                    <div className="space-y-1.5">
                      <h3
                        className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${theme.textMuted}`}
                      >
                        Creative &amp; Production Team
                      </h3>
                      <ul className={`text-xs ${theme.textSecondary} space-y-1`}>
                        {teamList.map((line, idx) =>
                          line.trim() === '' ? (
                            <li key={idx} className="h-2" aria-hidden="true" />
                          ) : (
                            <li key={idx}>{line}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  {hasCast && (
                    <div className="space-y-1.5">
                      <h3
                        className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${theme.textMuted}`}
                      >
                        Cast
                      </h3>
                      <ul className={`text-xs ${theme.textSecondary} space-y-1`}>
                        {castList.map((line, idx) =>
                          line.trim() === '' ? (
                            <li key={idx} className="h-2" aria-hidden="true" />
                          ) : (
                            <li key={idx}>{line}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Artistic Approach (between Credits and Performance Video) */}
            {work.approachNote?.trim() && (
              <div className="pt-1 space-y-1.5">
                <h3
                  className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${theme.textMuted}`}
                >
                  Artistic Approach
                </h3>
                <p className={`font-sans text-[13.5px] leading-relaxed whitespace-pre-line ${theme.textSecondary}`}>
                  {work.approachNote}
                </p>
              </div>
            )}

            {/* Performance Video Link */}
            {work.videoUrl && (
              <div className="pt-1 space-y-2">
                <h3
                  className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${theme.textMuted}`}
                >
                  Performance Video
                </h3>
                <div>
                  <a
                    href={work.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 text-xs ${theme.accentText} hover:underline underline-offset-4`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Watch Performance Video</span>
                  </a>
                </div>
              </div>
            )}

            {/* Press & Reviews Links */}
            {validPressLinks.length > 0 && (
              <div className="pt-1 space-y-2">
                <h3
                  className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${theme.textMuted}`}
                >
                  Press
                </h3>
                <div className="space-y-1.5">
                  {validPressLinks.map((press) => (
                    <a
                      key={press.id}
                      href={press.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs border ${theme.border} rounded-md hover:border-white/40 transition-colors`}
                    >
                      <span className="inline-flex items-center gap-2 truncate text-[#ECEEF2]">
                        <Newspaper className="w-3.5 h-3.5 shrink-0 text-[#9CB6D1]" />
                        <span className="truncate">{press.label.trim() || press.url}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#9CB6D1]" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Uploaded PDF / Document Attachments — opens readable preview */}
            {work.attachments && work.attachments.length > 0 && (
              <div className="pt-1 space-y-2">
                <h3
                  className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${theme.textMuted}`}
                >
                  Attachments
                </h3>
                <div className="space-y-1.5">
                  {work.attachments.map((att) => (
                    <button
                      key={att.id}
                      type="button"
                      onClick={() => setPreviewAttachment(att)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs border ${theme.border} rounded-md hover:border-white/40 transition-colors cursor-pointer text-left`}
                    >
                      <span className="inline-flex items-center gap-2 truncate text-[#ECEEF2]">
                        <FileText className="w-3.5 h-3.5 shrink-0 text-[#9CB6D1]" />
                        <span className="truncate">{att.name}</span>
                      </span>
                      <span className="inline-flex items-center gap-2 shrink-0">
                        {att.sizeLabel && (
                          <span className="font-mono text-[10px] text-[#868C96]">
                            {att.sizeLabel}
                          </span>
                        )}
                        <Eye className="w-3.5 h-3.5 text-[#9CB6D1]" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Prev / Next Production */}
          <div className={`pt-4 border-t ${theme.divider} flex items-center justify-between text-xs`}>
            <button
              type="button"
              disabled={currentIndex <= 0}
              onClick={() => currentIndex > 0 && onSelect(works[currentIndex - 1])}
              className={`inline-flex items-center gap-1.5 ${theme.textSecondary} hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer py-1`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <span className={`font-mono text-[11px] tabular-nums ${theme.textMuted}`}>
              {currentIndex + 1} / {works.length}
            </span>
            <button
              type="button"
              disabled={currentIndex >= works.length - 1}
              onClick={() => currentIndex < works.length - 1 && onSelect(works[currentIndex + 1])}
              className={`inline-flex items-center gap-1.5 ${theme.textSecondary} hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer py-1`}
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {previewAttachment && (
        <AttachmentPreviewModal
          attachment={previewAttachment}
          theme={theme}
          onClose={() => setPreviewAttachment(null)}
        />
      )}
    </div>
  );
}

function AttachmentPreviewModal({
  attachment,
  theme,
  onClose
}: {
  attachment: WorkAttachment;
  theme: ThemeTokens;
  onClose: () => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [imageMissing, setImageMissing] = useState(false);

  const lowerName = attachment.name.toLowerCase();
  const isPdf =
    attachment.url.startsWith('data:application/pdf') || lowerName.endsWith('.pdf');
  const isImage =
    attachment.url.startsWith('data:image/') ||
    /\.(png|jpe?g|gif|webp|svg)$/i.test(lowerName);
  const isText =
    attachment.url.startsWith('data:text/') ||
    /\.(txt|md|csv|json|log)$/i.test(lowerName);

  useEffect(() => {
    let createdUrl: string | null = null;
    let cancelled = false;
    setImageMissing(false);

    async function preparePreview() {
      if (!attachment.url.startsWith('data:')) {
        setBlobUrl(attachment.url);
        return;
      }
      try {
        const res = await fetch(attachment.url);
        const blob = await res.blob();
        if (cancelled) return;
        if (isText) {
          const txt = await blob.text();
          if (!cancelled) setTextContent(txt);
        }
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      } catch {
        if (!cancelled) setBlobUrl(attachment.url);
      }
    }

    void preparePreview();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [attachment.url, isText]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${attachment.name}`}
      className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-xs flex items-center justify-center p-3 md:p-6"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className={`${theme.surfaceBg} w-full max-w-5xl h-[88dvh] flex flex-col border ${theme.border} shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`flex shrink-0 items-center justify-between gap-2 px-3 py-3.5 sm:gap-4 sm:px-5 border-b ${theme.border} bg-[#18191C]`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#9CB6D1] shrink-0" />
            <p className="text-sm font-medium text-white truncate">{attachment.name}</p>
            {attachment.sizeLabel && (
              <span className="hidden sm:inline font-mono text-[11px] text-[#868C96] shrink-0">
                {attachment.sizeLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={blobUrl || attachment.url}
              download={attachment.name}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 text-white rounded transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="p-1.5 text-[#868C96] hover:text-white rounded transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-[#0E0F11]">
          {isPdf ? (
            <PdfCanvasViewer url={attachment.url} fileName={attachment.name} />
          ) : isImage ? (
            imageMissing ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-center">
                <FileText className="w-8 h-8 text-amber-400" />
                <p className="text-xs text-[#C2C6CE] max-w-md leading-relaxed">
                  {import.meta.env.DEV
                    ? 'This image file is missing on the server. Please re-upload it in Edit Portfolio.'
                    : 'This document image is temporarily unavailable.'}
                </p>
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4">
                <img
                  src={attachment.url}
                  alt={attachment.name}
                  onError={() => setImageMissing(true)}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            )
          ) : isText && textContent !== null ? (
            <pre className="p-6 md:p-8 font-sans text-sm leading-relaxed text-[#E4E7EC] whitespace-pre-wrap max-w-3xl mx-auto">
              {textContent}
            </pre>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-8 text-center">
              <FileText className="w-10 h-10 text-[#9CB6D1]" />
              <div className="space-y-1 max-w-md">
                <p className="text-sm text-white font-medium">{attachment.name}</p>
                <p className="text-xs text-[#9EA4AE]">
                  This document format cannot be rendered directly inside the browser. Upload a PDF
                  for instant page-by-page reading, or download the file below.
                </p>
              </div>
              <a
                href={blobUrl || attachment.url}
                download={attachment.name}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md ${theme.buttonBg} ${theme.buttonText}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
