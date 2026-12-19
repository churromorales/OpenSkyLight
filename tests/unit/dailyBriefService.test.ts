import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NewsFeedDto } from '../../src/shared/rss'
import { jokeForDate, wordForDate } from '../../src/shared/dailyBrief'
import type { RssService } from '../../src/main/services/rssService'
import { createDailyBriefService } from '../../src/main/services/dailyBriefService'

const newsround: NewsFeedDto = {
  feedId: 'newsround',
  label: 'BBC Newsround',
  fetchedAt: '2026-12-16T12:00:00.000Z',
  items: [
    { title: 'A kid-safe headline', link: 'https://example.com/news', publishedAt: null },
    { title: 'Another headline', link: null, publishedAt: null }
  ]
}

const premierLeague: NewsFeedDto = {
  feedId: 'premier-league',
  label: 'BBC Sport · Premier League',
  fetchedAt: '2026-12-16T12:00:00.000Z',
  items: [{ title: 'League update', link: null, publishedAt: null }]
}

describe('daily brief service', () => {
  afterEach(() => vi.useRealTimers())

  it('skips Watch Newsround programme links in favor of a news article', async () => {
    const article = { title: 'Tiny footprints reveal dormice habitats', link: 'https://www.bbc.co.uk/newsround/articles/abc', publishedAt: null }
    const rss = { getFeed: vi.fn(async () => ({ ...newsround, items: [
      { title: 'Watch Newsround', link: 'https://www.bbc.co.uk/newsround/news/watch_newsround', publishedAt: null },
      article
    ] })) } as unknown as RssService
    expect((await createDailyBriefService(rss).get()).news).toEqual(article)
  })

  it('returns the first kid-safe and Premier League stories with the local daily joke and word', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'))
    const rss = {
      getFeed: vi.fn(async (feedId: string) => feedId === 'newsround' ? newsround : premierLeague)
    } as unknown as RssService

    const brief = await createDailyBriefService(rss).get()

    expect(brief).toEqual({
      date: '2026-12-16',
      news: newsround.items[0],
      joke: jokeForDate('2026-12-16'),
      word: wordForDate('2026-12-16'),
      premierLeague: premierLeague.items[0]
    })
    expect(rss.getFeed).toHaveBeenCalledTimes(2)
    expect(rss.getFeed).toHaveBeenCalledWith('newsround')
    expect(rss.getFeed).toHaveBeenCalledWith('premier-league')
  })

  it('keeps the rest of the brief available when one feed fails', async () => {
    const rss = {
      getFeed: vi.fn(async (feedId: string) => {
        if (feedId === 'newsround') throw new Error('feed unavailable')
        return premierLeague
      })
    } as unknown as RssService

    const brief = await createDailyBriefService(rss).get()

    expect(brief.news).toBeNull()
    expect(brief.premierLeague).toEqual(premierLeague.items[0])
    expect(brief.joke.setup).toBeTruthy()
    expect(brief.word.definition).toBeTruthy()
  })
})
