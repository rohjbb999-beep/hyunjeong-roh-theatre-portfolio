/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { BioPage } from './components/BioPage';
import { ContactPage } from './components/ContactPage';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ResumePage } from './components/ResumePage';
import { WorksPage } from './components/WorksPage';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio';
import { PageId, PortfolioData, WorkItem } from './types/portfolio';
import {
  checkServerAssetsMissing,
  clearSavedPortfolio,
  collectAllPortfolioAssetUrls,
  loadPublishedSnapshot,
  loadSavedPortfolio,
  savePortfolioToStorage,
  syncPortfolioSnapshotToServer
} from './utils/portfolioStorage';
import { CHARCOAL_THEME } from './utils/themeTokens';
import { getCurrentPage, pageUrl, replaceLegacyRoute } from './utils/portfolioRoutes';

function hasCustomizations(saved: Partial<PortfolioData> | null): boolean {
  if (!saved) return false;
  if (saved._hasUserEdits) return true;
  if (saved.resumePdfUrl) return true;
  if (saved.bioLead && saved.bioLead !== DEFAULT_PORTFOLIO.bioLead) return true;
  if (
    Array.isArray(saved.bioParagraphs) &&
    JSON.stringify(saved.bioParagraphs) !== JSON.stringify(DEFAULT_PORTFOLIO.bioParagraphs)
  ) {
    return true;
  }
  if (saved.portraitUrl && saved.portraitUrl !== DEFAULT_PORTFOLIO.portraitUrl) return true;
  if (
    Array.isArray(saved.slideshowImages) &&
    saved.slideshowImages.some((s, idx) => s !== DEFAULT_PORTFOLIO.slideshowImages[idx])
  ) {
    return true;
  }
  if (Array.isArray(saved.works)) {
    if (saved.works.length !== DEFAULT_PORTFOLIO.works.length) return true;
    const hasEditedWork = saved.works.some((w) => {
      const def = DEFAULT_PORTFOLIO.works.find((d) => d.id === w.id);
      if (!def) return true;
      if ((w.attachments?.length || 0) > 0) return true;
      if ((w.pressLinks?.length || 0) > 0) return true;
      if (w.approachNote?.trim()) return true;
      if (w.photoCredit?.trim()) return true;
      if (w.videoUrl?.trim()) return true;
      if (JSON.stringify(w.galleryImages || []) !== JSON.stringify(def.galleryImages || [])) {
        return true;
      }
      if (
        w.title !== def.title ||
        w.role !== def.role ||
        (w.director || '') !== (def.director || '') ||
        JSON.stringify(w.productionTeamCredits || []) !==
          JSON.stringify(def.productionTeamCredits || []) ||
        JSON.stringify(w.castCredits || []) !== JSON.stringify(def.castCredits || [])
      ) {
        return true;
      }
      return false;
    });
    if (hasEditedWork) return true;
  }
  return false;
}

function mergeSavedPortfolio(parsed: Partial<PortfolioData>): PortfolioData {
  const oldNote = 'Available for MFA interviews, portfolio reviews, and artistic collaborations.';
  const hasLegacyCredits =
    parsed.assistantCredits?.some((c) => c.playwright?.startsWith('dir.')) ||
    parsed.directingCredits?.[0]?.playwright === 'Caryl Churchill' ||
    parsed.assistantCredits?.some((c) => c.role === 'Associate Director & Art Director') ||
    parsed.otherTheatreCredits?.some((c) => c.production === 'Letters Home*' && !c.playwright) ||
    parsed.otherTheatreCredits?.some(
      (c) => c.production === 'Seven Buttons*' && c.company === 'Korea National Theatre Festival'
    );
  const hasLegacyTraining = parsed.training?.some(
    (t) =>
      t.program === 'DU Theatre Technical Internship' &&
      t.instructor.includes('(Supervisor), Scenic')
  );
  const hasLegacySkills =
    parsed.skills?.some((s) => s.includes('SketchUp, QLab')) ||
    parsed.skills?.includes('QLab & SCS');

  const migratedWorks = (parsed.works || DEFAULT_PORTFOLIO.works).map((w) => {
    const def = DEFAULT_PORTFOLIO.works.find((d) => d.id === w.id);
    return {
      ...w,
      director: w.director !== undefined ? w.director : def?.director || '',
      photoCredit: w.photoCredit !== undefined ? w.photoCredit : '',
      productionTeamCredits:
        w.productionTeamCredits !== undefined ? w.productionTeamCredits : w.credits || [],
      castCredits: w.castCredits !== undefined ? w.castCredits : def?.castCredits || [],
      approachNote: w.approachNote !== undefined ? w.approachNote : '',
      pressLinks: w.pressLinks !== undefined ? w.pressLinks : []
    };
  });

  return {
    ...DEFAULT_PORTFOLIO,
    ...parsed,
    works: migratedWorks,
    directingCredits: hasLegacyCredits
      ? DEFAULT_PORTFOLIO.directingCredits
      : parsed.directingCredits || DEFAULT_PORTFOLIO.directingCredits,
    assistantCredits: hasLegacyCredits
      ? DEFAULT_PORTFOLIO.assistantCredits
      : parsed.assistantCredits || DEFAULT_PORTFOLIO.assistantCredits,
    devisedCredits: hasLegacyCredits
      ? DEFAULT_PORTFOLIO.devisedCredits
      : parsed.devisedCredits || DEFAULT_PORTFOLIO.devisedCredits,
    otherTheatreCredits: hasLegacyCredits
      ? DEFAULT_PORTFOLIO.otherTheatreCredits
      : parsed.otherTheatreCredits || DEFAULT_PORTFOLIO.otherTheatreCredits,
    training: hasLegacyTraining
      ? DEFAULT_PORTFOLIO.training
      : parsed.training || DEFAULT_PORTFOLIO.training,
    skills: hasLegacySkills
      ? DEFAULT_PORTFOLIO.skills
      : parsed.skills || DEFAULT_PORTFOLIO.skills,
    websiteNote:
      !parsed.websiteNote || parsed.websiteNote === oldNote
        ? DEFAULT_PORTFOLIO.websiteNote
        : parsed.websiteNote
  };
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(getCurrentPage);
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [portfolioData, setPortfolioData] = useState<PortfolioData>(DEFAULT_PORTFOLIO);
  const [syncStatus, setSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'missing' | 'error'
  >('idle');
  const latestDataRef = useRef<PortfolioData>(DEFAULT_PORTFOLIO);
  const syncTimerRef = useRef<number | null>(null);

  latestDataRef.current = portfolioData;

  const syncToServer = useCallback(async (dataToSync: PortfolioData) => {
    setSyncStatus('syncing');
    const result = await syncPortfolioSnapshotToServer(dataToSync);
    if (result.ok) {
      const hasMissing =
        (result.missingAssets?.length || 0) > 0 || (result.failedAssets?.length || 0) > 0;
      setSyncStatus(hasMissing ? 'missing' : 'synced');
      if (result.snapshotVersion) {
        setPortfolioData((prev) => {
          const updated = { ...prev, snapshotVersion: result.snapshotVersion };
          void savePortfolioToStorage(updated);
          return updated;
        });
      }
    } else {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadSavedPortfolio(), loadPublishedSnapshot()]).then(async ([saved, published]) => {
      if (cancelled) return;

      const savedCustomized = hasCustomizations(saved);
      let publishedIsNewer = Boolean(
        published &&
          (!savedCustomized ||
            (published.snapshotVersion &&
              saved?.snapshotVersion &&
              published.snapshotVersion > saved.snapshotVersion))
      );

      let missingPublished: string[] = [];
      if (published && import.meta.env.DEV) {
        missingPublished = await checkServerAssetsMissing(collectAllPortfolioAssetUrls(published));
        if (cancelled) return;
        // If server snapshot is missing asset files while local IndexedDB holds customizations,
        // prefer local IndexedDB so any retained data URLs can re-upload.
        if (publishedIsNewer && saved && savedCustomized && missingPublished.length > 0) {
          publishedIsNewer = false;
        }
      }

      if (published && publishedIsNewer) {
        const merged = mergeSavedPortfolio(published);
        setPortfolioData(merged);
        setSyncStatus(missingPublished.length > 0 ? 'missing' : 'synced');
        return;
      }

      if (saved) {
        const merged = mergeSavedPortfolio(saved);
        setPortfolioData(merged);
        if (savedCustomized && import.meta.env.DEV) {
          void syncToServer(merged);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [syncToServer]);

  const handleUserUpdate: Dispatch<SetStateAction<PortfolioData>> = useCallback(
    (updater) => {
      setPortfolioData((prev) => {
        const nextBase = typeof updater === 'function' ? updater(prev) : updater;
        const next: PortfolioData = { ...nextBase, _hasUserEdits: true };
        void savePortfolioToStorage(next);
        if (import.meta.env.DEV) {
          if (syncTimerRef.current) {
            window.clearTimeout(syncTimerRef.current);
          }
          setSyncStatus('syncing');
          syncTimerRef.current = window.setTimeout(() => {
            void syncToServer(latestDataRef.current);
          }, 700);
        }
        return next;
      });
    },
    [syncToServer]
  );

  useEffect(() => {
    const onLocationChange = () => {
      replaceLegacyRoute();
      setActivePage(getCurrentPage());
      setSelectedWorkId(null);
    };
    replaceLegacyRoute();
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setSelectedWorkId(null);
    const url = pageUrl(page);
    if (window.location.pathname !== url.pathname) window.history.pushState(null, '', url);
  };

  const handleReset = () => {
    setPortfolioData(DEFAULT_PORTFOLIO);
    setSyncStatus('idle');
    void clearSavedPortfolio();
  };

  const handleEditWork = (workId: string) => {
    setEditingWorkId(workId);
    setCustomizeOpen(true);
  };

  const isHome = activePage === 'home';
  const theme = CHARCOAL_THEME;
  const selectedWork: WorkItem | null = selectedWorkId
    ? portfolioData.works.find((w) => w.id === selectedWorkId) || null
    : null;

  return (
    <div className={`min-h-screen flex flex-col ${theme.pageBg} ${theme.textPrimary}`}>
      <Navbar
        artistName={portfolioData.name}
        activePage={activePage}
        theme={theme}
        onNavigate={handleNavigate}
        onOpenEditor={
          import.meta.env.DEV
            ? () => {
                setEditingWorkId(null);
                setCustomizeOpen(true);
              }
            : undefined
        }
      />

      {isHome ? (
        <main className="flex-1 w-full">
          <HomePage
            images={portfolioData.slideshowImages}
            positions={portfolioData.slideshowPositions}
            artistName={portfolioData.name}
          />
        </main>
      ) : (
        <>
          <main className="flex-1 max-w-[1260px] w-full mx-auto px-6 md:px-12 py-6 md:py-10">
            {activePage === 'bio' && <BioPage data={portfolioData} theme={theme} />}

            {activePage === 'works' && (
              <WorksPage
                works={portfolioData.works}
                selectedWork={selectedWork}
                theme={theme}
                onSelectWork={(work) => setSelectedWorkId(work ? work.id : null)}
                onEditWork={import.meta.env.DEV ? handleEditWork : undefined}
              />
            )}

            {activePage === 'resume' && <ResumePage data={portfolioData} theme={theme} />}

            {activePage === 'contact' && <ContactPage data={portfolioData} theme={theme} />}
          </main>

          <footer className={`border-t ${theme.divider} py-7 mt-12`}>
            <div
              className={`max-w-[1260px] mx-auto px-6 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${theme.textMuted}`}
            >
              <p>
                &copy; {new Date().getFullYear()} {portfolioData.name}
              </p>
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => handleNavigate('bio')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Bio
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('works')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Works
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('resume')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Connect
                </button>
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWorkId(null);
                      setCustomizeOpen(true);
                    }}
                    className={`${theme.accentText} hover:text-white transition-colors cursor-pointer font-medium`}
                  >
                    Edit Portfolio
                  </button>
                )}
              </div>
            </div>
          </footer>
        </>
      )}

      {import.meta.env.DEV && (
        <CustomizeDrawer
          isOpen={customizeOpen}
          data={portfolioData}
          initialWorkId={editingWorkId}
          syncStatus={syncStatus}
          onSyncNow={() => void syncToServer(latestDataRef.current)}
          onClose={() => {
            setCustomizeOpen(false);
            setEditingWorkId(null);
          }}
          onUpdate={handleUserUpdate}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
