import { describe, expect, it } from 'vitest'
import { parseArticleParagraphs, validateArticleUrl } from '../../src/main/services/newsArticle'

describe('BBC article reader', () => {
  it('accepts only HTTPS BBC Newsround and Sport URLs', () => {
    expect(validateArticleUrl('https://www.bbc.co.uk/newsround/articles/example')).toContain('/newsround/articles/example')
    for (const url of ['http://www.bbc.co.uk/sport/a', 'https://bbc.co.uk.evil.test/sport/a', 'https://localhost/sport/a', 'https://www.bbc.co.uk/news/a', 'https://user:pass@www.bbc.co.uk/sport/a']) {
      expect(() => validateArticleUrl(url)).toThrow()
    }
  })
  it('extracts readable paragraphs and decodes entities without publisher markup', () => {
    const html = '<nav><p>Navigation</p></nav><p class="ssrcss-abc-Paragraph xyz"><b>Tiny dormice</b> &amp; their habitat.</p><p class="ssrcss-abc-Paragraph xyz">The trust&#x27;s tunnels.</p><p class="ssrcss-abc-Paragraph xyz">The UK&amp;#x27;s dormice.</p><script>alert(1)</script>'
    expect(parseArticleParagraphs(html)).toEqual(['Tiny dormice & their habitat.', "The trust's tunnels.", "The UK's dormice."])
  })
})
