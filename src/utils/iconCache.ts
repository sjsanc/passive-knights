import { Swords, BowArrow } from 'lucide-react'
import { renderToString } from 'react-dom/server'
import { createElement } from 'react'

// Cache for loaded icon images
let cachedIcons: {
  melee: HTMLImageElement | null
  ranged: HTMLImageElement | null
} = {
  melee: null,
  ranged: null,
}

/**
 * Convert a Lucide React icon to an HTMLImageElement for canvas rendering
 */
function lucideIconToImage(
  IconComponent: typeof Swords | typeof BowArrow,
  size: number,
  color: string
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    // Render icon to SVG string
    const iconElement = createElement(IconComponent, { size, color, strokeWidth: 2 })
    const svgString = renderToString(iconElement)

    // Create data URL
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`

    // Load as image
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = dataUrl
  })
}

/**
 * Get cached icon image for canvas rendering
 * Loads and caches on first call
 */
export async function getIconImage(
  iconType: 'melee' | 'ranged'
): Promise<HTMLImageElement> {
  if (cachedIcons[iconType]) {
    return cachedIcons[iconType]!
  }

  const IconComponent = iconType === 'melee' ? Swords : BowArrow
  const image = await lucideIconToImage(IconComponent, 24, 'white')
  cachedIcons[iconType] = image

  return image
}

/**
 * Preload all icons (call on app init)
 */
export async function preloadIcons(): Promise<void> {
  await Promise.all([getIconImage('melee'), getIconImage('ranged')])
}
