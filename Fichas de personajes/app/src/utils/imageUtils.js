/**
 * Compresses an image file using an offscreen HTML5 canvas and converts it to WebP.
 * Then uploads it to /api/upload to be saved on disk, returning the relative URL.
 */
export async function compressAndUploadImage(file, options = {}) {
  const {
    maxWidth = 1024,
    maxHeight = 1024,
    quality = 0.82,
    prefix = 'img',
    folder = 'Uploads'
  } = options;

  // 1. Read file as image bitmap or via FileReader
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // 2. Compress and resize using HTML5 Canvas
  const compressedBase64 = await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (!width || !height) {
        resolve(dataUrl);
        return;
      }
      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      // Attempt to encode as webp, fallback to jpeg
      let result = canvas.toDataURL('image/webp', quality);
      if (!result.startsWith('data:image/webp')) {
        result = canvas.toDataURL('image/jpeg', quality);
      }
      if (result === 'data:,' || result.length < 24) {
        resolve(dataUrl);
        return;
      }
      resolve(result);
    };
    img.onerror = () => resolve(dataUrl); // Fallback to original
    img.src = dataUrl;
  });

  // 3. Upload to backend
  const mimeMatch = String(compressedBase64).match(/^data:image\/([a-zA-Z0-9+-]+);base64,/i);
  const rawSubtype = (mimeMatch?.[1] || 'jpeg').toLowerCase();
  const ext = rawSubtype === 'jpeg' ? 'jpg' : (rawSubtype === 'png' || rawSubtype === 'webp' || rawSubtype === 'gif' || rawSubtype === 'avif' ? rawSubtype : 'jpg');
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${cleanPrefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        folder,
        filename,
        data: compressedBase64
      })
    });

    if (res.ok) {
      const data = await res.json();
      if (data.url) return data.url;
      if (data.path) return `/${data.path}`;
    }
  } catch (err) {
    console.warn('Backend upload failed, falling back to compressed data URL:', err);
  }

  // Fallback: return compressed base64 if server upload failed
  return compressedBase64;
}

export function resolveItemImageUrl(image) {
  if (!image || typeof image !== 'string') return null;
  if (
    image.startsWith('http://') ||
    image.startsWith('https://') ||
    image.startsWith('data:') ||
    image.startsWith('/tienda/') ||
    image.startsWith('/Uploads/') ||
    image.startsWith('/uploads/') ||
    image.startsWith('/Stickers/') ||
    image.startsWith('/Mapas/')
  ) {
    return image;
  }
  return `/tienda/${image.replace(/^\/+/, '')}`;
}

