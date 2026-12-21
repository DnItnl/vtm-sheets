export async function preparePortrait(file: File): Promise<string> {
  const source = URL.createObjectURL(file)
  const canvas = document.createElement('canvas')
  try {
    // Use the browser's image decoder, including native phone photo formats.
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = reject
      image.src = source
    })

    const width = image.naturalWidth
    const height = image.naturalHeight
    const side = Math.min(width, height)
    canvas.width = canvas.height = 720
    const ctx = canvas.getContext('2d')
    if (!ctx || !side) throw new Error('Cannot draw portrait')
    ctx.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, 720, 720)

    // Browsers without a WebP encoder return PNG instead.
    const webp = canvas.toDataURL('image/webp', 0.85)
    if (webp.startsWith('data:image/webp;base64,')) return webp

    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#18171c'
    ctx.fillRect(0, 0, 720, 720)
    const jpeg = canvas.toDataURL('image/jpeg', 0.85)
    if (!jpeg.startsWith('data:image/jpeg;base64,')) throw new Error('Cannot encode portrait')
    return jpeg
  } finally {
    URL.revokeObjectURL(source)
    canvas.width = canvas.height = 0
  }
}
