/** Send all views in one image so verification uses a single vision input. */
export async function prepareValuationPhotos(urls: string[]): Promise<string[]> {
  if (!urls.length) return []
  const images = await Promise.all(urls.map(async url => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.src = url
    await image.decode()
    return image
  }))
  const side = 512
  const columns = Math.min(images.length, 2)
  const canvas = document.createElement('canvas')
  canvas.width = side * columns
  canvas.height = side * Math.ceil(images.length / columns)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudieron preparar las fotos.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  images.forEach((image, index) => {
    const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight))
    const width = image.naturalWidth * scale
    const height = image.naturalHeight * scale
    const x = side * (index % columns) + (side - width) / 2
    const y = side * Math.floor(index / columns) + (side - height) / 2
    ctx.drawImage(image, x, y, width, height)
  })
  return [canvas.toDataURL('image/jpeg', 0.78)]
}
