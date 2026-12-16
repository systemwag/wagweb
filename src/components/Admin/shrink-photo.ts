/** The server takes up to 4 MB: Vercel refuses request bodies over 4.5 MB. */
const MAX_BYTES = 4 * 1024 * 1024;
/** The largest width the site ever asks the image optimizer for. */
const MAX_EDGE = 2560;

/**
 * A phone photo weighs 5–12 MB. Larger than the limit, it is reduced right in
 * the browser; a file that fits is sent untouched.
 */
export async function fitForUpload(file: File): Promise<File> {
  if (file.size <= MAX_BYTES) return file;

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('файл не открывается как картинка');
  });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  // JPEG has no transparency: without this a transparent drawing turns black
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.9, 0.75]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_BYTES) {
      return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
    }
  }
  throw new Error('файл слишком большой, уменьшите его до 4 МБ');
}
