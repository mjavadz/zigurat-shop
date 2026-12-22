export async function compressImageFile(
  file: File,
  maxWidth = 1280,
  quality = 0.84,
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return file
  }

  return new Promise((resolve) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const scale = img.width > maxWidth ? maxWidth / img.width : 1
      const targetWidth = Math.round(img.width * scale)
      const targetHeight = Math.round(img.height * scale)

      const canvas = document.createElement('canvas')
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(file)
        return
      }
      // Fill white background for transparent PNGs converted to JPEG
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, targetWidth, targetHeight)
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

      // Use JPEG for maximum compatibility with all PHP/GD versions on shared cPanel hosts
      const targetMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
      const targetExt = targetMime === 'image/png' ? 'png' : 'jpg'

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file)
            return
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload'
          resolve(new File([blob], `${baseName}.${targetExt}`, { type: targetMime }))
        },
        targetMime,
        quality,
      )
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(file)
    }

    img.src = objectUrl
  })
}
