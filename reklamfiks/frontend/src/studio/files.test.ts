import { expect, it } from 'vitest'
import { filesToSave, slugOf } from './files'

it('puts the shop in the file name', () => {
  expect(slugOf('Café Drita & Söhne')).toBe('cafe-drita-sohne')
  expect(slugOf('Берберница Шеќер')).toBe('берберница-шекер')
  expect(slugOf('!!!')).toBe('reklamfiks')
})
it('saves four sample files, and all ten after the payment', () => {
  expect(filesToSave(7, 'Berber Shala', 'preview').map((f) => f.name)).toEqual([
    'berber-shala-ad-1-feed.jpg', 'berber-shala-ad-2-feed.jpg', 'berber-shala-ad-3-feed.jpg', 'berber-shala-reel.mp4',
  ])
  expect(filesToSave(7, 'Berber Shala', 'final')).toHaveLength(10)
  expect(filesToSave(7, 'Berber Shala', 'final')[0].url).toBe('/api/studio/packs/7/files/final/ad-1-feed.jpg')
})
