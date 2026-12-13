export async function optimizeDataUrlIfLargeImage(
  dataUrl: string,
  maxEdge = 1600,
  quality = 0.82
): Promise<string> {
  if (!dataUrl.startsWith('data:image/')) return dataUrl;
  const mimeMatch = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);/i);
  const mime = mimeMatch ? mimeMatch[1].toLowerCase() : '';
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(mime)) {
    return dataUrl;
  }
  // Skip already-compact files under ~220 KB
  if (dataUrl.length < 300_000) return dataUrl;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = dataUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return dataUrl;

    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Check if a PNG actually contains transparent pixels; if opaque, JPEG compresses far better
    let hasTransparency = false;
    if (mime === 'image/png') {
      try {
        const sampleW = Math.min(targetW, 128);
        const sampleH = Math.min(targetH, 128);
        const testCanvas = document.createElement('canvas');
        testCanvas.width = sampleW;
        testCanvas.height = sampleH;
        const testCtx = testCanvas.getContext('2d');
        if (testCtx) {
          testCtx.drawImage(canvas, 0, 0, sampleW, sampleH);
          const pixels = testCtx.getImageData(0, 0, sampleW, sampleH).data;
          for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] < 250) {
              hasTransparency = true;
              break;
            }
          }
        }
      } catch {
        hasTransparency = false;
      }
    }

    const outMime = hasTransparency ? 'image/png' : 'image/jpeg';
    const optimized = canvas.toDataURL(outMime, quality);
    if (optimized && optimized.length < dataUrl.length) {
      return optimized;
    }
  } catch {
    // Fallback to original dataUrl if canvas fails
  }
  return dataUrl;
}
