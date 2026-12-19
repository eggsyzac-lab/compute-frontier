import { validLogo } from './index'

// Decode once. Fit within a small square with transparency and no EXIF data.
export async function importLogo(file: File): Promise<string> {
  if (!file || file.size < 12 || file.size > 6 * 1024 * 1024) throw Error('Choose an image up to 6 MB.')
  const data = new Uint8Array(await file.slice(0, 32).arrayBuffer())
  const magic = (n: number, t: string) => String.fromCharCode(...data.slice(n, n + t.length)) === t
  const png = magic(0, '\x89PNG\r\n\x1a\n')
  if (!png && !magic(0, '\xff\xd8\xff') && !(magic(0, 'RIFF') && magic(8, 'WEBP')))
    throw Error('Choose a PNG, JPEG or WebP image.')
  const url = URL.createObjectURL(file)
  const img = new Image()
  try {
    // Read natural dimensions before a full-resolution decode. Avoid retaining
    // full-sized photos or metadata in a game snapshot.
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(Error('The selected file could not be read. Try a different image.'))
      img.src = url
    })
    const x = img.naturalWidth,
      y = img.naturalHeight
    if (!x || !y || x * y > 16_000_000 || Math.max(x, y) > 6000) throw Error('Use a logo smaller than 16 megapixels.')
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Image tools are unavailable on this device.')
    ctx.imageSmoothingQuality = 'high'
    const q = 64 / Math.max(x, y)
    ctx.drawImage(img, (64 - x * q) / 2, (64 - y * q) / 2, x * q, y * q)
    const data = canvas.toDataURL('image/png')
    if (!validLogo(data)) throw Error('Unable to prepare this logo. Try a simpler image.')
    return data
  } finally {
    URL.revokeObjectURL(url)
  }
}
