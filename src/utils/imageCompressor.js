/**
 * Compresses an uploaded image file directly in the browser using HTML5 Canvas.
 * Iteratively adjusts quality/size so the resulting Data URL always fits safely
 * inside Firestore document and Security Rules size limits.
 */
export async function compressImageFile(file, options = {}) {
  const {
    maxWidth = 600,
    maxHeight = 600,
    quality = 0.78,
    maxDataUrlLength = 220000,
  } = options;

  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, or WebP).');
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file is too large (max 15 MB before compression).');
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    image.src = dataUrl;
  });

  const encodeAt = (w, h, q) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let out = canvas.toDataURL('image/webp', q);
    if (!out.startsWith('data:image/webp')) {
      out = canvas.toDataURL('image/jpeg', q);
    }
    return out;
  };

  let scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
  let width = img.width * scale;
  let height = img.height * scale;
  let currentQuality = quality;
  let compressed = encodeAt(width, height, currentQuality);

  // Step down quality and dimensions if needed to stay under Firestore Rules limits
  let attempts = 0;
  while (compressed.length > maxDataUrlLength && attempts < 6) {
    attempts += 1;
    currentQuality = Math.max(0.35, currentQuality - 0.12);
    if (attempts >= 3) {
      width *= 0.78;
      height *= 0.78;
    }
    compressed = encodeAt(width, height, currentQuality);
  }

  if (compressed.length > maxDataUrlLength) {
    throw new Error(
      'Image could not be compressed small enough. Please choose a smaller image.'
    );
  }

  return compressed;
}
