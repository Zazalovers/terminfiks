// Fonts for the ads. All are SIL Open Font License, so they may be used in paid work.
import '@fontsource/sofia-sans-extra-condensed/800.css'
import '@fontsource/sofia-sans-extra-condensed/900.css'
import '@fontsource/sofia-sans/500.css'
import '@fontsource/sofia-sans/700.css'
import '@fontsource/sofia-sans/900.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/700.css'
import '@fontsource/tilt-neon/400.css'
import '@fontsource/caveat/700.css'
import '@fontsource/yeseva-one/400.css'

const ALL = [
  '800 40px "Sofia Sans Extra Condensed"', '900 40px "Sofia Sans Extra Condensed"',
  '500 40px "Sofia Sans"', '700 40px "Sofia Sans"', '900 40px "Sofia Sans"',
  '500 40px "IBM Plex Mono"', '700 40px "IBM Plex Mono"',
  '400 40px "Tilt Neon"', '700 40px "Caveat"', '400 40px "Yeseva One"',
]

const loaded = new Set<string>()
let last: Promise<unknown> = Promise.resolve()

/**
 * A canvas doesn't wait for fonts. Load them first, with the real text, so the browser
 * also fetches the files for ë, ç, ü or Cyrillic when the text needs them.
 * Rejects when a font can't be fetched, so no finished ad ever has the wrong letters.
 */
export async function loadAdFonts(text = ''): Promise<void> {
  const sample = `${text}${text.toLocaleUpperCase()}AaËëÇç0123456789`
  const fresh = [...new Set(sample)].filter((char) => !loaded.has(char))
  if (fresh.length > 0) {
    fresh.forEach((char) => loaded.add(char))
    last = Promise.all([last.catch(() => {}), ...ALL.map((font) => document.fonts.load(font, fresh.join('')))])
    // The next text tries again.
    last.catch(() => fresh.forEach((char) => loaded.delete(char)))
  }
  await last
}
