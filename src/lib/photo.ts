export async function resizePhoto(file: File, team: boolean) {
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'].includes(file.type))
    throw new Error('Escolha uma imagem PNG, JPG, WebP, AVIF ou GIF.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Escolha uma imagem de até 10 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx || !img.naturalWidth || !img.naturalHeight) throw new Error();
    const scale = 192 / (team ? Math.max : Math.min)(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (192 - w) / 2, (192 - h) / 2, w, h);
    return canvas.toDataURL('image/webp', 0.87);
  } catch {
    throw new Error('Não foi possível abrir essa imagem. Tente outro arquivo.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
