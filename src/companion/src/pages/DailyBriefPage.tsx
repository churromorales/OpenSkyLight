import { DateTime } from 'luxon'
import { jokeForDate, wordForDate } from '@shared/dailyBrief'
import { Card, SectionLabel } from '../components/ui'
import { useDailyBrief } from '../api/hooks'

export function DailyBriefPage() {
  const date = DateTime.local().toISODate()!
  const joke = jokeForDate(date)
  const word = wordForDate(date)
  const { data: brief, isError } = useDailyBrief()
  const news = brief?.news
  const premierLeague = brief?.premierLeague

  return (
    <div className="flex flex-col gap-3">
      <Card className="border-l-4 border-accent">
        <SectionLabel>Kid-safe news</SectionLabel>
        <p className="mb-2 text-xs font-bold text-ink-faint">Newsround</p>
        {news ? (
          <h2 className="font-display text-xl font-semibold leading-snug">{news.title}</h2>
        ) : (
          <p className="text-base font-semibold text-ink-soft">
            {isError ? 'No news story is available right now.' : 'Loading today’s story…'}
          </p>
        )}
      </Card>

      <Card className="divide-y divide-line/70">
        <section className="pb-3">
          <SectionLabel>Joke of the day</SectionLabel>
          <p className="text-base font-bold">{joke.setup}</p>
          <p className="mt-1 text-base font-semibold text-ink-soft">{joke.punchline}</p>
        </section>

        <section className="py-3">
          <SectionLabel>Word of the day</SectionLabel>
          <p className="font-display text-2xl font-semibold">{word.word}</p>
          <p className="mt-1 text-base font-semibold text-ink-soft">{word.definition}</p>
        </section>

        <section className="pt-3">
          <SectionLabel>Premier League</SectionLabel>
          {premierLeague ? (
            <p className="text-base font-bold leading-snug">{premierLeague.title}</p>
          ) : (
            <p className="text-base font-semibold text-ink-soft">
              {isError ? 'No league update is available right now.' : 'Loading the latest update…'}
            </p>
          )}
        </section>
      </Card>
    </div>
  )
}
