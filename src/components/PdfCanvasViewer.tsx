import { ExternalLink, FileWarning, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { useEffect, useRef, useState } from 'react';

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
    const controller = new AbortController();

    setLoading(true);
    setError(null);
    setIsMissingFile(false);
    setPdfDoc(null);
    setNumPages(0);

    async function loadPdf() {
      try {
        const response = await fetch(url, { signal: controller.signal });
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

        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        loadingTask = pdfjs.getDocument({ data: bytes });
        const doc = await loadingTask.promise;
        if (cancelled) return;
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
      controller.abort();
      if (loadingTask) {
        void loadingTask.destroy();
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
          {!url.startsWith('data:') && !isMissingFile && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded hover:bg-white/10 text-[#C2C6CE] hover:text-white transition-colors mr-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open PDF</span>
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
      <div ref={containerRef} className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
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
          <div className="flex w-max min-w-full flex-col items-center gap-5">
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
  const [shouldRender, setShouldRender] = useState(pageNumber === 1);
  const [renderFailed, setRenderFailed] = useState(false);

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

        const container = containerRef.current;
        const padding = container ? window.getComputedStyle(container) : null;
        const availableWidth = Math.min(
          860,
          (container?.clientWidth || 840) -
            (padding ? parseFloat(padding.paddingLeft) + parseFloat(padding.paddingRight) : 0) - 2
        );
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = (availableWidth / baseViewport.width) * zoom;
        const viewport = page.getViewport({ scale: fitScale });
        const outputScale = Math.min(
          window.devicePixelRatio || 1,
          2,
          Math.sqrt(4_000_000 / (viewport.width * viewport.height))
        );
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');

        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
          transform: [outputScale, 0, 0, outputScale, 0, 0]
        });
        await renderTask.promise;
      } catch {
        if (!cancelled) setRenderFailed(true);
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
      {renderFailed ? (
        <p className="max-w-64 p-4 text-center text-xs text-black">
          Page {pageNumber} could not be previewed. Use Open PDF or Download.
        </p>
      ) : <canvas ref={canvasRef} className="block" />}
    </div>
  );
}
