// On a phone, sharing is the only way to get a picture into the photo library.
// On a computer a normal download is better.

const onPhone = () => matchMedia('(pointer: coarse)').matches

export function canShareFiles(): boolean {
  try {
    return onPhone() && navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }) === true
  } catch {
    return false
  }
}

export async function fetchFiles(urls: { url: string; name: string }[]): Promise<File[]> {
  return Promise.all(urls.map(async ({ url, name }) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${response.status}`)
    const blob = await response.blob()
    return new File([blob], name, { type: blob.type })
  }))
}

/**
 * Opens the share sheet. Phones only allow that right after a tap, and a slow download can take
 * longer than they wait. Then the answer is "tap-again" and the files are ready for the next tap.
 */
export async function shareFiles(files: File[]): Promise<'done' | 'tap-again'> {
  try {
    await navigator.share({ files })
    return 'done'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') return 'tap-again'
    if (error instanceof DOMException && error.name === 'AbortError') return 'done' // closed the sheet
    throw error
  }
}

export function downloadFiles(urls: { url: string; name: string }[]) {
  for (const { url, name } of urls) {
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.append(link)
    link.click()
    link.remove()
  }
}
