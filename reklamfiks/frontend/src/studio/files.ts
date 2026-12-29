import { renderPack } from '../ads/export'
import type { Photo } from '../ads/draw'
import type { AdPack } from '../ads/types'
import { api } from '../lib/api'

export const fileUrl = (packId: number, variant: 'source' | 'preview' | 'final', name: string) => `/api/studio/packs/${packId}/files/${variant}/${name}`

/** "Café Drita" → "cafe-drita", so nobody mixes up the files of two shops. */
export const slugOf = (shop: string): string =>
  shop.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'reklamfiks'

/** Everything renderPack makes, to save on this device. The sample has one picture per ad, the paid pack has every format. */
export function filesToSave(packId: number, shop: string, variant: 'preview' | 'final'): { url: string; name: string }[] {
  const formats = variant === 'preview' ? ['feed'] : ['feed', 'story', 'square']
  const names = [1, 2, 3].flatMap((n) => formats.map((format) => `ad-${n}-${format}.jpg`))
  return [...names, 'reel.mp4'].map((name) => ({ url: fileUrl(packId, variant, name), name: `${slugOf(shop)}-${name}` }))
}

/** Makes all files in this browser and puts them on the server. */
export async function makeFiles(packId: number, pack: AdPack, photo: Photo | null, onProgress: (share: number) => void, signal: AbortSignal): Promise<{ playsOnInstagram: boolean }> {
  // Without this, phones switch the screen off in the middle of the video.
  const lock = await navigator.wakeLock?.request('screen').catch(() => null)
  try {
    const { files, playsOnInstagram } = await renderPack(pack, photo, (share) => onProgress(share * 0.92), signal)
    for (const [i, file] of files.entries()) {
      await api('PUT', `/studio/packs/${packId}/files/${file.variant}/${file.name}`, file.blob, signal)
      onProgress(0.92 + ((i + 1) / files.length) * 0.08)
    }
    return { playsOnInstagram }
  } finally {
    void lock?.release()
  }
}
