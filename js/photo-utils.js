/**
 * Image intake helpers. Everything runs locally in the browser: no fetch to
 * an upload endpoint and no persistence beyond this tab's in-memory URLs.
 */

/** Decode a blob URL enough to validate it and read its true orientation. */
export function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      callback(value);
    };
    const timer = window.setTimeout(() => finish(reject, new Error('image decode timed out')), 15000);
    image.decoding = 'async';
    image.onload = () => finish(resolve, image);
    image.onerror = () => finish(reject, new Error('image could not be decoded'));
    image.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function revoke(url) {
  try { URL.revokeObjectURL(url); } catch { /* already revoked */ }
}

/**
 * Validate, optionally downscale to keep mobile texture memory bounded, and
 * return a new object URL owned by the caller (revoke after removal).
 */
export async function prepareImage(blob, { maxDimension = 1600 } = {}) {
  if (!blob || !blob.size) throw new Error('not an image');
  // Some galleries hand over a File with an empty MIME type. The decoder is
  // the real gatekeeper here; the caller already filtered by extension.
  const originalUrl = URL.createObjectURL(blob);
  let finalUrl = originalUrl;
  try {
    const image = await loadImageElement(originalUrl);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error('empty image');
    const longest = Math.max(width, height);
    if (longest > maxDimension) {
      const ratio = maxDimension / longest;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('canvas unavailable');
      // JPEG has no alpha channel: flatten transparent artwork onto a dark
      // neutral that disappears into both theme backgrounds.
      context.fillStyle = '#120b10';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const resized = await canvasToBlob(canvas, 'image/jpeg', 0.88);
      canvas.width = canvas.height = 0;
      if (!resized) throw new Error('image resize failed');
      finalUrl = URL.createObjectURL(resized);
      revoke(originalUrl);
    }
    return { url: finalUrl, aspect: width / height };
  } catch (error) {
    revoke(finalUrl);
    throw error;
  }
}

/** Fetch a bundled sample and feed it through the same validation pipeline. */
export async function prepareSample(url, options) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`sample request failed: ${response.status}`);
  const blob = await response.blob();
  return prepareImage(blob, options);
}

export { revoke as revokeObjectUrl };
