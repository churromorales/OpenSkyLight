import { DateTime } from 'luxon'
import { jokeForDate, wordForDate, type DailyBriefDto } from '@shared/dailyBrief'
import type { RssService } from './rssService'

export function createDailyBriefService(rss: RssService) {
  async function get(): Promise<DailyBriefDto> {
    const date = DateTime.local().toISODate()!
    const [news, premierLeague] = await Promise.all([
      rss.getFeed('newsround').then((feed) =>
        feed.items.find((item) => item.link?.includes('/newsround/articles/')) ??
        feed.items.find((item) => !/^watch newsround\b/i.test(item.title)) ?? null
      ).catch(() => null),
      rss.getFeed('premier-league').then((feed) => feed.items[0] ?? null).catch(() => null)
    ])
    return { date, news, joke: jokeForDate(date), word: wordForDate(date), premierLeague }
  }

  return { get }
}

export type DailyBriefService = ReturnType<typeof createDailyBriefService>
