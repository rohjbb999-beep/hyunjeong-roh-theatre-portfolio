import { ExternalLink, FileWarning, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useEffect, useRef, useState } from 'react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  url: string;
  fileName: string;
}

function hasPdfHeader(bytes: Uint8Array): boolean {
  const scanLimit = Math.min(bytes.length, 1024);
  for (let i = 0; i <= scanLimit - 4; i += 1) {
    if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46) {
      return true;
    }
  }
  return false;
}

export function PdfCanvasViewer({ url, fileName }: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMissingFile, setIsMissingFile] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;

    setLoading(true);
    setError(null);
    setIsMissingFile(false);
    setPdfDoc(null);
    setNumPages(0);

    async function loadPdf() {
      try {
        const response = await fetch(url);
        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!response.ok || contentType.includes('text/html')) {
          if (!cancelled) {
            setIsMissingFile(true);
            setError(
              import.meta.env.DEV
                ? 'This PDF file is missing on the server. Please re-upload it in Edit Portfolio.'
                : 'This document is temporarily unavailable.'
            );
            setLoading(false);
          }
          return;
        }

        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        const bytes = new Uint8Array(buffer);
        if (!hasPdfHeader(bytes)) {
          if (!cancelled) {
            setIsMissingFile(true);
            setError(
              import.meta.env.DEV
                ? 'This PDF file appears incomplete or missing on the server. Please re-upload it in Edit Portfolio.'
                : 'Unable to render this PDF inline. Please use Download above.'
            );
            setLoading(false);
          }
          return;
        }

        loadingTask = pdfjsLib.getDocument({ data: bytes });
        const doc = await loadingTask.promise;
        if (cancelled) {
          void doc.cleanup();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError('Unable to render this PDF inline. Please use Download above.');
          setLoading(false);
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
      if (loadedDoc) {
        void loadedDoc.cleanup();
      }
    };
  }, [url]);

  return (
    <div className="flex flex-col h-full w-full bg-[#0E0F11]">
      {/* Subtle Reader Controls */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#24262A] bg-[#141518] text-xs text-[#9EA4AE] shrink-0">
        <span className="font-mono text-[11px]">
          {loading
            ? 'Loading PDF...'
            : error
            ? 'Preview unavailable'
            : `${numPages} ${numPages === 1 ? 'page' : 'pages'}`}
        </span>
        <div className="flex items-center gap-2">
          {!url.startsWith('data:') && !error && !loading && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded hover:bg-white/10 text-[#C2C6CE] hover:text-white transition-colors mr-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span className="hidden sm:inline">Open Tab</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] tabular-nums w-11 text-center text-[#ECEEF2]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Pages Area */}
      <div ref={containerRef} className="flex-1 overflow-auto p-4 md:p-6">
        {loading && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-xs text-[#9EA4AE]">
            <Loader2 className="w-6 h-6 animate-spin text-[#9CB6D1]" />
            <span>Rendering {fileName}...</span>
          </div>
        )}

        {error && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6">
            {isMissingFile && <FileWarning className="w-8 h-8 text-amber-400" />}
            <p className="text-xs text-[#C2C6CE] max-w-md leading-relaxed">{error}</p>
          </div>
        )}

        {pdfDoc && !loading && !error && (
          <div className="flex flex-col items-center gap-5">
            {Array.from({ length: numPages }, (_, idx) => (
              <PdfPageCanvas
                key={`${idx + 1}-${zoom}`}
                pdfDoc={pdfDoc}
                pageNumber={idx + 1}
                zoom={zoom}
                containerRef={containerRef}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  zoom,
  containerRef
}: {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 3);

  useEffect(() => {
    if (shouldRender) return;
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { root: containerRef.current, rootMargin: '500px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender, containerRef]);

  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function renderPage() {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const availableWidth = Math.max(
          320,
          Math.min(860, (containerRef.current?.clientWidth || 840) - 48)
        );
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = (availableWidth / baseViewport.width) * zoom;
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: fitScale });
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);
        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport
        });
        await renderTask.promise;
      } catch {
        // ignore cancelled render tasks
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, zoom, containerRef, shouldRender]);

  return (
    <div
      ref={wrapperRef}
      className="shadow-xl border border-[#24262A] bg-white min-h-[240px] flex items-center justify-center"
    >
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}
