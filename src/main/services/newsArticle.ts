import { XMLParser } from 'fast-xml-parser'

const decoder = new XMLParser({ ignoreAttributes: true, trimValues: true })

export function validateArticleUrl(raw: string): string {
  const url = new URL(raw)
  if (url.protocol !== 'https:' || !['www.bbc.co.uk', 'www.bbc.com', 'bbc.co.uk', 'bbc.com'].includes(url.hostname) ||
    url.port || url.username || url.password || !/^\/(newsround|sport)\//.test(url.pathname)) {
    throw new Error('Only BBC Newsround and BBC Sport articles can be opened')
  }
  return url.toString()
}

/** Extract prose only; never send executable publisher HTML to the renderer. */
export function parseArticleParagraphs(html: string): string[] {
  const paragraphs: string[] = []
  const body = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? html
  for (const match of body.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)) {
    if (!/\bParagraph\b/i.test(match[1])) continue
    const stripped = match[2].replace(/<[^>]*>/g, '').trim()
    if (!stripped) continue
    let text = stripped
    for (let pass = 0; pass < 3; pass++) {
      const numericDecoded = text.replace(/&#(x[0-9a-f]+|\d+);/gi, (entity, code: string) => {
        const point = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : parseInt(code, 10)
        return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : entity
      })
      const decoded = decoder.parse(`<text>${numericDecoded}</text>`).text
      const next = typeof decoded === 'string' || typeof decoded === 'number' ? String(decoded).trim() : ''
      if (next === text) break
      text = next
      if (!/&(?:#\d+|#x[0-9a-f]+|amp|quot|apos|lt|gt|nbsp);/i.test(text)) break
    }
    if (text && !/^(copyright\s*©|this (video|audio) (can not|cannot|can't) be played)/i.test(text)) paragraphs.push(text)
  }
  return paragraphs
}

export async function getNewsArticle(rawUrl: string): Promise<{ paragraphs: string[]; source: string }> {
  const source = validateArticleUrl(rawUrl)
  const response = await fetch(source, { signal: AbortSignal.timeout(10_000), redirect: 'error' })
  if (!response.ok) throw new Error('The article is unavailable right now')
  const paragraphs = parseArticleParagraphs(await response.text())
  if (!paragraphs.length) throw new Error('This story has no readable article text. It may be a video.')
  return { paragraphs, source }
}
