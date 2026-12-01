/**
 * Compresses an uploaded image file directly in the browser using HTML5 Canvas.
 * Keeps documents lightweight for zero-cost Firestore storage without needing
 * a paid Firebase Storage bucket or manual external uploads.
 */
export async function compressImageFile(file, options = {}) {
  const { maxWidth = 600, maxHeight = 600, quality = 0.78 } = options;

  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, or WebP).');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image file is too large (max 10 MB before compression).');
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

  let { width, height } = img;
  const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
  width = Math.round(width * ratio);
  height = Math.round(height * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP when supported, fallback to JPEG
  let compressed = canvas.toDataURL('image/webp', quality);
  if (!compressed.startsWith('data:image/webp')) {
    compressed = canvas.toDataURL('image/jpeg', quality);
  }

  return compressed;
}
