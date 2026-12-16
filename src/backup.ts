// Applications on Android often return a generic content MIME type. Detect
// gzip by header so that renaming a backup does not invalidate the file.
export const limit = 16 * 1024 * 1024
export async function readBackup(file: Blob) {
  if (file.size > limit) throw new Error('Backup exceeds 16 MB.')
  const header = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (header[0] !== 31 || header[1] !== 139) return file.text()
  if (typeof DecompressionStream === 'undefined')
    throw new Error('Update Android System WebView or use a JSON backup.')
  const reader = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  const chunks: string[] = []
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > limit) {
        await reader.cancel()
        throw new Error('Backup exceeds 16 MB.')
      }
      chunks.push(decoder.decode(value, { stream: true }))
    }
    chunks.push(decoder.decode())
    return chunks.join('')
  } finally {
    reader.releaseLock()
  }
}
export async function zipBackup(file: Blob) {
  return new Response(file.stream().pipeThrough(new CompressionStream('gzip'))).blob()
}
export function encodeFile(file: Blob) {
  return new Promise<string>((ok, fail) => {
    const reader = new FileReader()
    reader.onerror = () => fail(reader.error)
    reader.onload = () => ok(String(reader.result).split(',')[1])
    reader.readAsDataURL(file)
  })
}
