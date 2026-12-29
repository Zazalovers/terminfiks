/** "https://www.instagram.com/berber.shala/?hl=de" or "@berber.shala" → "berber.shala". Empty when it can't be an account. */
export function handleOf(text: string): string {
  const name = text.trim().replace(/^.*instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(name) ? name : ''
}

/** Instagram has no way to fill in the text, so the app copies it first. */
export const instagramChat = (handle: string): string => `https://ig.me/m/${handle}`
