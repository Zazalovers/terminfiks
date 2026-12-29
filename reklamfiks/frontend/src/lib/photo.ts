import type { Photo } from '../ads/draw'

/** iPhones send a JPEG instead of their own format when only these are accepted. */
export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp'

export async function openPhoto(file: Blob): Promise<Photo> {
  const image = await createImageBitmap(file)
  return { source: image, w: image.width, h: image.height }
}

/**
 * Phone photos are huge. This makes them as big as the largest ad needs, upright, and always a JPEG.
 * It also drops hidden data such as where the photo was taken.
 */
export async function shrinkPhoto(file: Blob, longest = 2200): Promise<Blob> {
  const { source, w, h } = await openPhoto(file)
  const scale = Math.min(1, longest / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff' // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob returned nothing'))), 'image/jpeg', 0.9),
  )
}
