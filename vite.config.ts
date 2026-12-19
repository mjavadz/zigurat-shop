import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { activeSiteConfig } from './src/config/site'

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function siteMetaHtmlPlugin(): Plugin {
  const { brand, hero } = activeSiteConfig
  const title = brand.nameEn
    ? `${brand.nameFa} | ${brand.taglineFa} — ${brand.nameEn}`
    : `${brand.nameFa} | ${brand.taglineFa}`
  const description = brand.shortDescriptionFa || brand.taglineFa
  const image = hero.imageUrl || '/images/hero-villa-lifestyle.jpg'

  return {
    name: 'site-meta-html',
    transformIndexHtml(html) {
      return html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(title)}</title>`)
        .replace(
          /<meta\s+name="description"[\s\S]*?\/?>/i,
          `<meta name="description" content="${escapeAttr(description)}" />`,
        )
        .replace(
          /<meta\s+property="og:title"[\s\S]*?\/?>/i,
          `<meta property="og:title" content="${escapeAttr(title)}" />`,
        )
        .replace(
          /<meta\s+property="og:description"[\s\S]*?\/?>/i,
          `<meta property="og:description" content="${escapeAttr(description)}" />`,
        )
        .replace(
          /<meta\s+property="og:image"[\s\S]*?\/?>/i,
          `<meta property="og:image" content="${escapeAttr(image)}" />`,
        )
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), siteMetaHtmlPlugin()],
})
