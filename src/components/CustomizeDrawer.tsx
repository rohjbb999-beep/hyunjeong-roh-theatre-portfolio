import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { ChangeEvent, Dispatch, SetStateAction, useEffect, useState } from 'react';
import {
  PortfolioData,
  SlideFocalPosition,
  WorkAttachment,
  WorkCategory,
  WorkItem
} from '../types/portfolio';
import { optimizeDataUrlIfLargeImage } from '../utils/imageOptimize';
import {
  checkServerAssetsMissing,
  collectAllPortfolioAssetUrls
} from '../utils/portfolioStorage';

interface CustomizeDrawerProps {
  isOpen: boolean;
  data: PortfolioData;
  initialWorkId: string | null;
  syncStatus?: 'idle' | 'syncing' | 'synced' | 'missing' | 'error';
  onSyncNow?: () => void;
  onClose: () => void;
  onUpdate: Dispatch<SetStateAction<PortfolioData>>;
  onReset: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const raw = reader.result;
        if (file.type.startsWith('image/')) {
          void optimizeDataUrlIfLargeImage(raw).then(resolve, () => resolve(raw));
        } else {
          resolve(raw);
        }
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read blob'));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function urlToDataUrlForBackup(url: string | undefined): Promise<string | undefined> {
  if (!url || !url.startsWith('/portfolio-assets/')) return url;
  try {
    const res = await fetch(url);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || ct.includes('text/html')) return url;
    const blob = await res.blob();
    return await readBlobAsDataUrl(blob);
  } catch {
    return url;
  }
}

export function CustomizeDrawer({
  isOpen,
  data,
  initialWorkId,
  syncStatus = 'idle',
  onSyncNow,
  onClose,
  onUpdate,
  onReset
}: CustomizeDrawerProps) {
  const [selectedWorkId, setSelectedWorkId] = useState<string>(
    initialWorkId || data.works[0]?.id || ''
  );
  const [dragPhotoIdx, setDragPhotoIdx] = useState<number | null>(null);
  const [dragOverPhotoIdx, setDragOverPhotoIdx] = useState<number | null>(null);
  const [dragWorkIdx, setDragWorkIdx] = useState<number | null>(null);
  const [dragOverWorkIdx, setDragOverWorkIdx] = useState<number | null>(null);
  const [storageStats, setStorageStats] = useState<{
    assetCount: number;
    estimatedBuildBytes: number;
    limitBytes: number;
  } | null>(null);
  const [missingUrls, setMissingUrls] = useState<string[]>([]);
  const [exportingBackup, setExportingBackup] = useState(false);

  useEffect(() => {
    if (initialWorkId) {
      setSelectedWorkId(initialWorkId);
    } else if (!data.works.some((w) => w.id === selectedWorkId)) {
      setSelectedWorkId(data.works[0]?.id || '');
    }
  }, [initialWorkId, data.works, selectedWorkId]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch('/api/storage-stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((stats) => {
        if (!cancelled && stats?.ok) {
          setStorageStats({
            assetCount: stats.assetCount,
            estimatedBuildBytes: stats.estimatedBuildBytes,
            limitBytes: stats.limitBytes
          });
        }
      })
      .catch(() => {
        // ignore
      });

    const urls = collectAllPortfolioAssetUrls(data);
    void checkServerAssetsMissing(urls).then((missing) => {
      if (!cancelled) setMissingUrls(missing);
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, syncStatus, data]);

  if (!isOpen) return null;

  const missingSet = new Set(missingUrls);
  const workMissingCounts = data.works
    .map((w) => {
      const photoMissing = (w.galleryImages || []).filter((g) => missingSet.has(g)).length;
      const attMissing = (w.attachments || []).filter((a) => missingSet.has(a.url)).length;
      return {
        id: w.id,
        title: w.title || 'Untitled',
        count: photoMissing + attMissing
      };
    })
    .filter((item) => item.count > 0);
  const resumeMissing = Boolean(data.resumePdfUrl && missingSet.has(data.resumePdfUrl));
  const portraitMissing = Boolean(data.portraitUrl && missingSet.has(data.portraitUrl));
  const missingSlidesCount = data.slideshowImages.filter((s) => missingSet.has(s)).length;

  const activeWork = data.works.find((w) => w.id === selectedWorkId) || null;

  const updateWork = (workId: string, patch: Partial<WorkItem>) => {
    onUpdate((prev) => ({
      ...prev,
      works: prev.works.map((w) => (w.id === workId ? { ...w, ...patch } : w))
    }));
  };

  const handleAddWork = () => {
    const newWork: WorkItem = {
      id: `work-${Date.now()}`,
      title: 'Untitled Production',
      playwright: '',
      role: 'Director',
      director: '',
      category: 'Directing',
      venue: '',
      location: '',
      year: '2026',
      galleryImages: [],
      photoCredit: '',
      isArchivalPlate: false,
      credits: [],
      productionTeamCredits: [],
      castCredits: [],
      approachNote: '',
      videoUrl: '',
      pressLinks: [],
      attachments: []
    };
    onUpdate((prev) => ({ ...prev, works: [...prev.works, newWork] }));
    setSelectedWorkId(newWork.id);
  };

  const handleDeleteWork = (workId: string) => {
    onUpdate((prev) => {
      const nextWorks = prev.works.filter((w) => w.id !== workId);
      setSelectedWorkId(nextWorks[0]?.id || '');
      return { ...prev, works: nextWorks };
    });
  };

  const moveWorkItem = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    onUpdate((prev) => {
      const list = [...prev.works];
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
        return prev;
      }
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...prev, works: list };
    });
  };

  const handlePortraitUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    onUpdate((prev) => ({ ...prev, portraitUrl: url }));
  };

  const handleSlideshowUpload = async (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    onUpdate((prev) => {
      const nextSlides = [...prev.slideshowImages];
      while (nextSlides.length <= index) {
        nextSlides.push('');
      }
      nextSlides[index] = url;
      return { ...prev, slideshowImages: nextSlides };
    });
  };

  const handleSlideshowRemove = (index: number) => {
    onUpdate((prev) => {
      const nextSlides = prev.slideshowImages.filter((_, i) => i !== index);
      const nextPositions = (prev.slideshowPositions || []).filter((_, i) => i !== index);
      return { ...prev, slideshowImages: nextSlides, slideshowPositions: nextPositions };
    });
  };

  const handleSlideshowPositionChange = (index: number, pos: SlideFocalPosition) => {
    onUpdate((prev) => {
      const nextPositions: SlideFocalPosition[] = [...(prev.slideshowPositions || [])];
      while (nextPositions.length <= index) {
        nextPositions.push('left');
      }
      nextPositions[index] = pos;
      return { ...prev, slideshowPositions: nextPositions };
    });
  };

  const handleWorkPhotoAdd = async (work: WorkItem, e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const uploadedUrls = await Promise.all(files.map(readFileAsDataUrl));
    onUpdate((prev) => ({
      ...prev,
      works: prev.works.map((w) => {
        if (w.id !== work.id) return w;
        const currentPhotos =
          w.galleryImages && w.galleryImages.length > 0
            ? w.galleryImages
            : w.imageUrl
            ? [w.imageUrl]
            : [];
        const nextImages = [...currentPhotos, ...uploadedUrls];
        return {
          ...w,
          galleryImages: nextImages,
          imageUrl: nextImages[0],
          isArchivalPlate: false
        };
      })
    }));
  };

  const moveWorkPhoto = (workId: string, fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    onUpdate((prev) => ({
      ...prev,
      works: prev.works.map((w) => {
        if (w.id !== workId) return w;
        const list = [...(w.galleryImages || [])];
        if (fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
          return w;
        }
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return {
          ...w,
          galleryImages: list,
          imageUrl: list[0]
        };
      })
    }));
  };

  const handleWorkAttachmentUpload = async (work: WorkItem, e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const newAttachments: WorkAttachment[] = await Promise.all(
      files.map(async (file, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        name: file.name,
        url: await readFileAsDataUrl(file),
        sizeLabel: formatFileSize(file.size)
      }))
    );

    onUpdate((prev) => ({
      ...prev,
      works: prev.works.map((w) =>
        w.id === work.id
          ? { ...w, attachments: [...(w.attachments || []), ...newAttachments] }
          : w
      )
    }));
  };

  const handleResumePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    onUpdate((prev) => ({
      ...prev,
      resumePdfUrl: url,
      resumePdfName: file.name
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit Portfolio Content"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#1A1B1E] text-[#F0F1F3] border-l border-[#2A2C30] h-full overflow-y-auto shadow-2xl p-6 md:p-8 space-y-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#2A2C30] pb-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg uppercase tracking-[0.16em] text-white">
              Edit Portfolio
            </h2>
            <p className="text-xs text-[#868C96] mt-0.5">
              Customize works, photos, video links, PDF attachments, bio, and contact.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="p-2 text-[#868C96] hover:text-white rounded-md hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {missingSet.size > 0 && (
          <div className="p-3.5 rounded-md border border-amber-500/40 bg-amber-500/10 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="text-amber-200 font-medium">
                  {missingSet.size} uploaded {missingSet.size === 1 ? 'file is' : 'files are'} missing
                  from the server
                </p>
                <p className="text-[#D4D7DD] leading-relaxed">
                  Click any item below to jump to it and re-upload its photos or PDFs (or use{' '}
                  <strong>Import Backup</strong> at the bottom if you exported a backup JSON).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pl-6">
              {missingSlidesCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  Home Slides ({missingSlidesCount})
                </span>
              )}
              {portraitMissing && (
                <span className="px-2 py-0.5 text-[11px] rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  Bio Portrait (1)
                </span>
              )}
              {resumeMissing && (
                <span className="px-2 py-0.5 text-[11px] rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  Resume PDF (1)
                </span>
              )}
              {workMissingCounts.map((wm) => (
                <button
                  key={wm.id}
                  type="button"
                  onClick={() => setSelectedWorkId(wm.id)}
                  className="px-2 py-0.5 text-[11px] rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/35 cursor-pointer"
                >
                  {wm.title} ({wm.count})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Works Dossier Editor */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9CB6D1]">
              Works &amp; Production Details
            </h3>
            <button
              type="button"
              onClick={handleAddWork}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white/10 hover:bg-white/20 text-white rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Work</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {data.works.map((w, wIdx) => {
                const isDragging = dragWorkIdx === wIdx;
                const isDragOver = dragOverWorkIdx === wIdx && dragWorkIdx !== wIdx;
                return (
                  <button
                    key={w.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      setDragWorkIdx(wIdx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(wIdx));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragWorkIdx !== null && dragWorkIdx !== wIdx) {
                        setDragOverWorkIdx(wIdx);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverWorkIdx === wIdx) setDragOverWorkIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragWorkIdx !== null && dragWorkIdx !== wIdx) {
                        moveWorkItem(dragWorkIdx, wIdx);
                      }
                      setDragWorkIdx(null);
                      setDragOverWorkIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragWorkIdx(null);
                      setDragOverWorkIdx(null);
                    }}
                    onClick={() => setSelectedWorkId(w.id)}
                    title="Click to edit or drag to reorder"
                    className={`px-2.5 py-1.5 text-xs rounded border transition-all cursor-grab active:cursor-grabbing ${
                      isDragOver
                        ? 'border-[#9CB6D1] ring-2 ring-[#9CB6D1]/60 scale-[1.03]'
                        : isDragging
                        ? 'opacity-40'
                        : w.id === selectedWorkId
                        ? 'bg-white text-[#151515] border-white font-medium'
                        : 'bg-[#121315] text-[#C2C6CE] border-[#2A2C30] hover:border-white/40'
                    }`}
                  >
                    {w.title || 'Untitled'}
                  </button>
                );
              })}
            </div>
            {activeWork && data.works.length > 1 && (
              <div className="flex items-center justify-between text-[11px] text-[#868C96]">
                <span>Drag piece tabs above to reorder (or use arrows)</span>
                <div className="flex items-center gap-1">
                  {(() => {
                    const activeIdx = data.works.findIndex((w) => w.id === activeWork.id);
                    return (
                      <>
                        <button
                          type="button"
                          disabled={activeIdx <= 0}
                          onClick={() => moveWorkItem(activeIdx, activeIdx - 1)}
                          aria-label="Move selected work earlier"
                          className="p-1 rounded border border-[#2A2C30] hover:border-white/50 text-[#C2C6CE] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={activeIdx < 0 || activeIdx >= data.works.length - 1}
                          onClick={() => moveWorkItem(activeIdx, activeIdx + 1)}
                          aria-label="Move selected work later"
                          className="p-1 rounded border border-[#2A2C30] hover:border-white/50 text-[#C2C6CE] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          {activeWork && (
            <div className="p-4 bg-[#121315] border border-[#2A2C30] rounded-lg space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">Title</label>
                  <input
                    type="text"
                    value={activeWork.title}
                    onChange={(e) => updateWork(activeWork.id, { title: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">Category</label>
                  <select
                    value={activeWork.category}
                    onChange={(e) =>
                      updateWork(activeWork.id, { category: e.target.value as WorkCategory })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  >
                    <option value="Directing">Directing</option>
                    <option value="Devised">Devised</option>
                    <option value="Additional">Additional</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">Playwright / Author</label>
                  <input
                    type="text"
                    value={activeWork.playwright}
                    onChange={(e) => updateWork(activeWork.id, { playwright: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">My Role</label>
                  <input
                    type="text"
                    value={activeWork.role}
                    onChange={(e) => updateWork(activeWork.id, { role: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">Director (if not you)</label>
                  <input
                    type="text"
                    value={activeWork.director || ''}
                    placeholder="e.g., dir. Gregory Ungar"
                    onChange={(e) => updateWork(activeWork.id, { director: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">Where (Venue)</label>
                  <input
                    type="text"
                    value={activeWork.venue}
                    onChange={(e) => updateWork(activeWork.id, { venue: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">City / Country</label>
                  <input
                    type="text"
                    value={activeWork.location}
                    onChange={(e) => updateWork(activeWork.id, { location: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">When (Year)</label>
                  <input
                    type="text"
                    value={activeWork.year}
                    onChange={(e) => updateWork(activeWork.id, { year: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
                  />
                </div>
              </div>

              {/* 2-Column Credits: Creative & Production Team & Cast (Enter & blank lines preserved) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">
                    Creative &amp; Production Team (Role: Name)
                  </label>
                  <textarea
                    rows={5}
                    placeholder={'Director: Hyunjeong Roh\nScenic Design: ...\nLighting Design: ...'}
                    value={(activeWork.productionTeamCredits ?? activeWork.credits ?? []).join('\n')}
                    onChange={(e) =>
                      updateWork(activeWork.id, {
                        productionTeamCredits: e.target.value.split('\n')
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">
                    Cast (Character — Actor)
                  </label>
                  <textarea
                    rows={5}
                    placeholder={'Role Name — Actor Name\nRole Name — Actor Name'}
                    value={(activeWork.castCredits ?? []).join('\n')}
                    onChange={(e) =>
                      updateWork(activeWork.id, {
                        castCredits: e.target.value.split('\n')
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                  />
                </div>
              </div>

              {/* Artistic Approach */}
              <div className="space-y-1">
                <label className="block text-[11px] text-[#868C96]">
                  Artistic Approach (1 sentence to a short paragraph — what you focused on or cared about)
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe your directing/design approach, focus, or creative process for this production..."
                  value={activeWork.approachNote || ''}
                  onChange={(e) => updateWork(activeWork.id, { approachNote: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                />
              </div>

              {/* Performance Video Link */}
              <div className="space-y-1">
                <label className="block text-[11px] text-[#868C96]">
                  Performance Video Link (optional)
                </label>
                <input
                  type="url"
                  value={activeWork.videoUrl || ''}
                  placeholder="https://www.youtube.com/watch?v=..."
                  onChange={(e) => updateWork(activeWork.id, { videoUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                />
              </div>

              {/* Press Links */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] text-[#868C96]">
                    Press Links ({activeWork.pressLinks?.length || 0})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateWork(activeWork.id, {
                        pressLinks: [
                          ...(activeWork.pressLinks || []),
                          { id: `press-${Date.now()}`, label: '', url: '' }
                        ]
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-white/10 hover:bg-white/20 text-white rounded cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Press Link</span>
                  </button>
                </div>

                {activeWork.pressLinks && activeWork.pressLinks.length > 0 && (
                  <div className="space-y-2">
                    {activeWork.pressLinks.map((press) => (
                      <div
                        key={press.id}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                      >
                        <input
                          type="text"
                          value={press.label}
                          placeholder="Publication / Title"
                          onChange={(e) =>
                            updateWork(activeWork.id, {
                              pressLinks: (activeWork.pressLinks || []).map((p) =>
                                p.id === press.id ? { ...p, label: e.target.value } : p
                              )
                            })
                          }
                          className="sm:w-2/5 px-2.5 py-1.5 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                        />
                        <div className="flex-1 flex items-center gap-1.5">
                          <input
                            type="url"
                            value={press.url}
                            placeholder="https://..."
                            onChange={(e) =>
                              updateWork(activeWork.id, {
                                pressLinks: (activeWork.pressLinks || []).map((p) =>
                                  p.id === press.id ? { ...p, url: e.target.value } : p
                                )
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateWork(activeWork.id, {
                                pressLinks: (activeWork.pressLinks || []).filter(
                                  (p) => p.id !== press.id
                                )
                              })
                            }
                            aria-label="Remove press link"
                            className="p-1.5 text-[#868C96] hover:text-red-400 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Multiple Photos Upload + Photo Copyright */}
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#868C96]">
                    Photo Credit / Copyright (displayed beneath photos)
                  </label>
                  <input
                    type="text"
                    value={activeWork.photoCredit || ''}
                    placeholder="e.g., Photo © Photographer Name"
                    onChange={(e) => updateWork(activeWork.id, { photoCredit: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#1A1B1E] border border-[#31343A] rounded text-white placeholder:text-[#5C626B] focus:outline-none focus:border-white/60"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] text-[#868C96]">
                    Production Photos ({activeWork.galleryImages?.length || 0}) — Drag to reorder (1st = Thumbnail)
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeWork.galleryImages?.some((g) => missingSet.has(g)) && (
                      <button
                        type="button"
                        onClick={() => {
                          const kept = activeWork.galleryImages.filter((g) => !missingSet.has(g));
                          updateWork(activeWork.id, {
                            galleryImages: kept,
                            imageUrl: kept[0]
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/35 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Clear Missing</span>
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] bg-white/10 hover:bg-white/20 text-white rounded cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Add Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleWorkPhotoAdd(activeWork, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {activeWork.galleryImages && activeWork.galleryImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {activeWork.galleryImages.map((imgSrc, idx) => {
                      const isDragging = dragPhotoIdx === idx;
                      const isDragOver = dragOverPhotoIdx === idx && dragPhotoIdx !== idx;
                      return (
                        <div
                          key={`${imgSrc.slice(0, 24)}-${idx}`}
                          draggable
                          onDragStart={(e) => {
                            setDragPhotoIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(idx));
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragPhotoIdx !== null && dragPhotoIdx !== idx) {
                              setDragOverPhotoIdx(idx);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverPhotoIdx === idx) {
                              setDragOverPhotoIdx(null);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragPhotoIdx !== null && dragPhotoIdx !== idx) {
                              moveWorkPhoto(activeWork.id, dragPhotoIdx, idx);
                            }
                            setDragPhotoIdx(null);
                            setDragOverPhotoIdx(null);
                          }}
                          onDragEnd={() => {
                            setDragPhotoIdx(null);
                            setDragOverPhotoIdx(null);
                          }}
                          title="Drag to reorder photo"
                          className={`group relative aspect-[4/3] rounded overflow-hidden border bg-[#0B0C0E] cursor-grab active:cursor-grabbing transition-all select-none ${
                            isDragOver
                              ? 'border-[#9CB6D1] ring-2 ring-[#9CB6D1]/60 scale-[1.03]'
                              : isDragging
                              ? 'opacity-40 border-white/50'
                              : 'border-[#2A2C30] hover:border-white/40'
                          }`}
                        >
                          <img
                            src={imgSrc}
                            alt={`Work photo ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-contain pointer-events-none"
                          />

                          {/* Thumbnail / Missing / Index badge */}
                          <span
                            className={`absolute bottom-1 left-1 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-[0.06em] rounded ${
                              missingSet.has(imgSrc)
                                ? 'bg-amber-500 text-[#111214] font-semibold'
                                : idx === 0
                                ? 'bg-[#9CB6D1] text-[#111214] font-semibold'
                                : 'bg-black/75 text-[#C2C6CE]'
                            }`}
                          >
                            {missingSet.has(imgSrc)
                              ? 'Missing'
                              : idx === 0
                              ? 'Thumbnail'
                              : `#${idx + 1}`}
                          </span>

                          {/* Quick left/right reorder buttons on hover */}
                          {activeWork.galleryImages.length > 1 && (
                            <div className="absolute bottom-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveWorkPhoto(activeWork.id, idx, idx - 1);
                                  }}
                                  aria-label="Move photo earlier"
                                  className="p-0.5 bg-black/80 text-white rounded hover:bg-white hover:text-black cursor-pointer"
                                >
                                  <ArrowLeft className="w-2.5 h-2.5" />
                                </button>
                              )}
                              {idx < activeWork.galleryImages.length - 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveWorkPhoto(activeWork.id, idx, idx + 1);
                                  }}
                                  aria-label="Move photo later"
                                  className="p-0.5 bg-black/80 text-white rounded hover:bg-white hover:text-black cursor-pointer"
                                >
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextImages = activeWork.galleryImages.filter((_, i) => i !== idx);
                              updateWork(activeWork.id, {
                                galleryImages: nextImages,
                                imageUrl: nextImages[0]
                              });
                            }}
                            aria-label="Remove photo"
                            className="absolute top-1 right-1 p-0.5 bg-black/75 text-white rounded-full hover:bg-red-700 cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* PDF / Document Attachments (Unlimited, multi-file) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] text-[#868C96]">
                    PDF &amp; Document Attachments ({activeWork.attachments?.length || 0}) — Unlimited
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] bg-white/10 hover:bg-white/20 text-white rounded cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload Documents</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.txt,.rtf,.odt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*"
                      onChange={(e) => handleWorkAttachmentUpload(activeWork, e)}
                      className="hidden"
                    />
                  </label>
                </div>

                {activeWork.attachments && activeWork.attachments.length > 0 && (
                  <div className="space-y-1.5">
                    {activeWork.attachments.map((att) => {
                      const isAttMissing = missingSet.has(att.url);
                      return (
                        <div
                          key={att.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs bg-[#1A1B1E] border rounded ${
                            isAttMissing ? 'border-amber-500/50' : 'border-[#31343A]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 truncate text-[#ECEEF2]">
                            <FileText
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isAttMissing ? 'text-amber-400' : 'text-[#9CB6D1]'
                              }`}
                            />
                            <span className="truncate">{att.name}</span>
                            {isAttMissing && (
                              <span className="shrink-0 text-[10px] font-mono text-amber-300">
                                (Missing — re-upload)
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateWork(activeWork.id, {
                                attachments: activeWork.attachments.filter((a) => a.id !== att.id)
                              })
                            }
                            className="text-[#868C96] hover:text-red-400 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {data.works.length > 1 && (
                <div className="pt-2 border-t border-[#24262A] flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleDeleteWork(activeWork.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete This Work</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Identity & Home Slideshow */}
        <div className="space-y-4 border-t border-[#2A2C30] pt-5">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9CB6D1]">
            Name &amp; Home Slideshow
          </h3>

          <div className="space-y-1">
            <label className="block text-xs text-[#C2C6CE]">Name</label>
            <input
              type="text"
              value={data.name}
              onChange={(e) => onUpdate({ ...data, name: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#121315] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
            />
          </div>

          {(() => {
            const slideSlotCount = Math.max(6, data.slideshowImages.length);
            const filledCount = data.slideshowImages.filter((s) => Boolean(s && s.trim())).length;
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs text-[#C2C6CE]">
                    Home Slideshow Photos ({filledCount} / {slideSlotCount})
                  </label>
                  <span className="text-[11px] text-[#868C96]">
                    Phone/Tablet crop defaults to Left
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {Array.from({ length: slideSlotCount }).map((_, idx) => {
                    const src = data.slideshowImages[idx] || '';
                    const isFilled = Boolean(src && src.trim());
                    const currentPos: SlideFocalPosition = data.slideshowPositions?.[idx] || 'left';
                    return (
                      <div key={idx} className="space-y-1">
                        <div
                          className={`aspect-square rounded overflow-hidden relative group border ${
                            isFilled
                              ? 'bg-[#121315] border-[#2A2C30]'
                              : 'bg-[#121315]/70 border-dashed border-[#3E424A] hover:border-white/60'
                          }`}
                        >
                          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
                            {isFilled ? (
                              <>
                                <img
                                  src={src}
                                  alt={`Slide ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute inset-0 bg-black/55 text-white text-[10px] font-medium flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  Swap #{idx + 1}
                                </span>
                              </>
                            ) : (
                              <div className="flex flex-col items-center justify-center gap-1 text-[#9EA4AE] group-hover:text-white px-1 text-center">
                                <Plus className="w-4 h-4" />
                                <span className="text-[10px] font-mono">Slide {idx + 1}</span>
                              </div>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSlideshowUpload(idx, e)}
                              className="hidden"
                            />
                          </label>
                          {isFilled && filledCount > 1 && (
                            <button
                              type="button"
                              onClick={() => handleSlideshowRemove(idx)}
                              aria-label={`Remove slide ${idx + 1}`}
                              className="absolute top-1 right-1 p-0.5 bg-black/75 text-white rounded-full opacity-0 group-hover:opacity-100 hover:bg-red-700 transition-opacity cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                        {isFilled && (
                          <div className="grid grid-cols-3 rounded overflow-hidden border border-[#2A2C30] text-[9px] font-mono">
                            {(['left', 'center', 'right'] as SlideFocalPosition[]).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                title={`Mobile crop focus: ${pos}`}
                                onClick={() => handleSlideshowPositionChange(idx, pos)}
                                className={`py-0.5 uppercase cursor-pointer ${
                                  currentPos === pos
                                    ? 'bg-white text-[#151515] font-semibold'
                                    : 'bg-[#121315] text-[#868C96] hover:text-white'
                                }`}
                              >
                                {pos[0]}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Bio Page */}
        <div className="space-y-4 border-t border-[#2A2C30] pt-5">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9CB6D1]">
            Bio Page
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs text-[#C2C6CE]">Bio Portrait Photo (3:4)</label>
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...data,
                    portraitZoom: 1,
                    portraitPosX: 50,
                    portraitPosY: 50,
                    portraitFit: 'cover'
                  })
                }
                className="text-[11px] text-[#868C96] hover:text-white cursor-pointer"
              >
                Reset Framing
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white border border-[#31343A] rounded-md hover:border-white/60 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Bio Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePortraitUpload}
                  className="hidden"
                />
              </label>

              <div className="inline-flex rounded-md border border-[#31343A] overflow-hidden text-[11px]">
                <button
                  type="button"
                  onClick={() => onUpdate({ ...data, portraitFit: 'cover' })}
                  className={`px-2.5 py-1.5 cursor-pointer ${
                    (data.portraitFit ?? 'cover') === 'cover'
                      ? 'bg-white text-[#151515] font-medium'
                      : 'bg-[#121315] text-[#C2C6CE]'
                  }`}
                >
                  Fill Frame
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ ...data, portraitFit: 'contain' })}
                  className={`px-2.5 py-1.5 cursor-pointer ${
                    data.portraitFit === 'contain'
                      ? 'bg-white text-[#151515] font-medium'
                      : 'bg-[#121315] text-[#C2C6CE]'
                  }`}
                >
                  Fit Full
                </button>
              </div>
            </div>

            <div className="p-3 bg-[#121315] border border-[#2A2C30] rounded-md space-y-2.5">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#868C96]">
                  <span>Zoom</span>
                  <span className="font-mono tabular-nums text-[#C2C6CE]">
                    {Math.round((data.portraitZoom ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.05}
                  value={data.portraitZoom ?? 1}
                  onChange={(e) =>
                    onUpdate({ ...data, portraitZoom: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#9CB6D1] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#868C96]">
                    <span>Horizontal</span>
                    <span className="font-mono tabular-nums">{data.portraitPosX ?? 50}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={data.portraitPosX ?? 50}
                    onChange={(e) =>
                      onUpdate({ ...data, portraitPosX: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#9CB6D1] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#868C96]">
                    <span>Vertical</span>
                    <span className="font-mono tabular-nums">{data.portraitPosY ?? 50}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={data.portraitPosY ?? 50}
                    onChange={(e) =>
                      onUpdate({ ...data, portraitPosY: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#9CB6D1] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-[#C2C6CE]">Lead Sentence</label>
            <input
              type="text"
              value={data.bioLead}
              onChange={(e) => onUpdate({ ...data, bioLead: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#121315] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-[#C2C6CE]">
              Biography Paragraphs (blank line = new paragraph, *title* = italics)
            </label>
            <textarea
              rows={4}
              value={data.bioParagraphs.join('\n\n')}
              onChange={(e) =>
                onUpdate({
                  ...data,
                  bioParagraphs: e.target.value
                    .split(/\n\s*\n/)
                    .map((p) => p.trim())
                    .filter(Boolean)
                })
              }
              className="w-full px-3 py-2 text-xs bg-[#121315] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#C2C6CE] cursor-pointer">
            <input
              type="checkbox"
              checked={data.showUpcoming}
              onChange={(e) => onUpdate({ ...data, showUpcoming: e.target.checked })}
              className="rounded border-stone-500"
            />
            <span>Show Upcoming section on Bio page</span>
          </label>
        </div>

        {/* Connect Form Settings */}
        <div className="space-y-4 border-t border-[#2A2C30] pt-5">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9CB6D1]">
            Connect Form
          </h3>

          <div className="space-y-1">
            <label className="block text-xs text-[#C2C6CE]">
              Destination Email (not displayed publicly — used when visitors submit the form)
            </label>
            <input
              type="email"
              value={data.contactEmail}
              onChange={(e) => onUpdate({ ...data, contactEmail: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#121315] border border-[#31343A] rounded text-white focus:outline-none focus:border-white/60"
            />
          </div>
        </div>

        {/* Resume Options & PDF File */}
        <div className="space-y-3 border-t border-[#2A2C30] pt-5">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9CB6D1]">
            Resume &amp; Download PDF
          </h3>

          <label className="flex items-center gap-2.5 text-xs text-[#C2C6CE] cursor-pointer pb-1">
            <input
              type="checkbox"
              checked={Boolean(data.showResumeYears)}
              onChange={(e) => onUpdate({ ...data, showResumeYears: e.target.checked })}
              className="rounded border-stone-500"
            />
            <span>Show production years on Resume credits</span>
          </label>

          <p className="text-xs text-[#868C96]">
            Upload your own formatted PDF resume so visitors download your exact file from the
            Resume page.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white border border-[#31343A] rounded-md hover:border-white/60 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{data.resumePdfUrl ? 'Replace Resume PDF' : 'Upload Resume PDF'}</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleResumePdfUpload}
                className="hidden"
              />
            </label>

            {data.resumePdfUrl && (
              <button
                type="button"
                onClick={() =>
                  onUpdate({ ...data, resumePdfUrl: undefined, resumePdfName: undefined })
                }
                className="inline-flex items-center gap-1.5 text-xs text-[#868C96] hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <div className="px-3 py-2 text-xs bg-[#121315] border border-[#2A2C30] rounded flex items-center gap-2 text-[#C2C6CE]">
            <FileText className="w-3.5 h-3.5 text-[#9CB6D1] shrink-0" />
            <span className="truncate">
              {data.resumePdfUrl
                ? `Active PDF: ${data.resumePdfName || 'Custom Resume.pdf'}`
                : 'Currently using auto-generated PDF (no custom file uploaded)'}
            </span>
          </div>
        </div>

        {/* Publish Sync & Backup */}
        <div className="space-y-3 border-t border-[#2A2C30] pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9CB6D1]">
              Publish &amp; Backup
            </h3>
            {syncStatus === 'synced' && missingSet.size === 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                <Check className="w-3 h-3" />
                <span>Saved for Publish (All files verified)</span>
              </span>
            )}
            {(syncStatus === 'missing' || (syncStatus === 'synced' && missingSet.size > 0)) && (
              <span className="text-[11px] text-amber-400">
                {missingSet.size || 'Some'} files missing — re-upload above
              </span>
            )}
            {syncStatus === 'syncing' && (
              <span className="text-[11px] text-[#9CB6D1]">
                Syncing files — wait for &ldquo;Saved for Publish&rdquo;
              </span>
            )}
            {syncStatus === 'error' && (
              <span className="text-[11px] text-amber-400">
                Sync paused — click Save for Publish
              </span>
            )}
          </div>

          <p className="text-xs text-[#868C96]">
            Photos and large PDFs are automatically compressed on upload so you can add hundreds of
            works safely under the 250 MB publish limit (for videos, paste a YouTube, Vimeo, or
            Drive URL above).
          </p>

          {storageStats && (
            <div className="p-2.5 bg-[#121315] border border-[#2A2C30] rounded space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#C2C6CE]">
                <span>
                  Publish Build Size ({storageStats.assetCount} synced files)
                </span>
                <span className="font-mono tabular-nums text-white">
                  {(storageStats.estimatedBuildBytes / (1024 * 1024)).toFixed(1)} MB / 250 MB
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#24262A] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    storageStats.estimatedBuildBytes / storageStats.limitBytes > 0.85
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(2, (storageStats.estimatedBuildBytes / storageStats.limitBytes) * 100)
                    )}%`
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {onSyncNow && (
              <button
                type="button"
                onClick={onSyncNow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 text-white rounded cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save for Publish</span>
              </button>
            )}

            <button
              type="button"
              disabled={exportingBackup}
              onClick={async () => {
                setExportingBackup(true);
                try {
                  const backupData: PortfolioData = {
                    ...data,
                    portraitUrl: (await urlToDataUrlForBackup(data.portraitUrl)) || '',
                    resumePdfUrl: await urlToDataUrlForBackup(data.resumePdfUrl),
                    slideshowImages: await Promise.all(
                      data.slideshowImages.map(async (s) => (await urlToDataUrlForBackup(s)) || s)
                    ),
                    works: await Promise.all(
                      data.works.map(async (w) => {
                        const galleryImages = await Promise.all(
                          (w.galleryImages || []).map(async (g) => (await urlToDataUrlForBackup(g)) || g)
                        );
                        const attachments = await Promise.all(
                          (w.attachments || []).map(async (att) => ({
                            ...att,
                            url: (await urlToDataUrlForBackup(att.url)) || att.url
                          }))
                        );
                        return {
                          ...w,
                          imageUrl: (await urlToDataUrlForBackup(w.imageUrl)) || galleryImages[0],
                          galleryImages,
                          attachments
                        };
                      })
                    )
                  };
                  const blob = new Blob([JSON.stringify(backupData, null, 2)], {
                    type: 'application/json'
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'hyunjeong_portfolio_backup.json';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                } finally {
                  setExportingBackup(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#C2C6CE] border border-[#31343A] hover:border-white/50 rounded cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingBackup ? 'Preparing Backup...' : 'Export Backup'}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#C2C6CE] border border-[#31343A] hover:border-white/50 rounded cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Import Backup</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const parsed = JSON.parse(text) as PortfolioData;
                    if (parsed && Array.isArray(parsed.works)) {
                      onUpdate({ ...parsed, _hasUserEdits: true });
                    }
                  } catch {
                    // ignore invalid backup JSON
                  }
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="border-t border-[#2A2C30] pt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs text-[#868C96] hover:text-red-400 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[#F0F1F3] text-[#151515] rounded-md hover:bg-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
