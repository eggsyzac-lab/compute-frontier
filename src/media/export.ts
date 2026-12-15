import { Capacitor } from '@capacitor/core'

// Only a deliberate tap on a media control calls this function. Send the selected
// artwork, never the original prompt, player profile, or any game state.
export const nativeShare = Capacitor.isNativePlatform()
export async function sendFile(blob: Blob, name: string) {
  if (nativeShare) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ])
    const encoded = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('Unable to read creation.'))
      reader.onload = () => resolve(String(reader.result).split(',')[1])
      reader.readAsDataURL(blob)
    })
    // The provider installed by Capacitor exposes the private cache to an
    // explicitly selected recipient. Reuse one file per format to bound storage.
    const result = await Filesystem.writeFile({ path: name, directory: Directory.Cache, data: encoded })
    await Share.share({ files: [result.uri], title: 'Share artwork', dialogTitle: 'Share creation' })
  } else {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 9000)
  }
}
