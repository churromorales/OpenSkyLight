import type { LeagueMatch, PremierLeagueDetails } from '@shared/premierLeague'
import type { RssService } from './rssService'

/** External payloads are untrusted; skip incomplete matches. */
export function parseScoreboard(payload: unknown): LeagueMatch[] {
  const events = (payload as { events?: unknown[] } | null)?.events
  if (!Array.isArray(events)) return []
  return events.flatMap((raw): LeagueMatch[] => {
    const event = raw as {
      id?: string; date?: string; status?: { type?: { state?: string; detail?: string } }
      competitions?: { competitors?: { homeAway?: string; score?: string; team?: { displayName?: string } }[] }[]
    }
    if (!event || !event.id || !event.date || !Number.isFinite(Date.parse(event.date))) return []
    const competitors = event.competitions?.[0]?.competitors ?? []
    const home = competitors.find((team) => team.homeAway === 'home')
    const away = competitors.find((team) => team.homeAway === 'away')
    if (!home?.team?.displayName || !away?.team?.displayName) return []
    const state = event.status?.type?.state
    if (state !== 'pre' && state !== 'in' && state !== 'post') return []
    return [{
      id: event.id, date: event.date, home: home.team.displayName, away: away.team.displayName,
      homeScore: state === 'pre' ? null : home.score ?? null,
      awayScore: state === 'pre' ? null : away.score ?? null,
      state, status: event.status?.type?.detail ?? ''
    }]
  })
}

export function createPremierLeagueService(rss: RssService) {
  let cached: PremierLeagueDetails | null = null
  async function get(): Promise<PremierLeagueDetails> {
    if (cached && Date.now() - Date.parse(cached.fetchedAt) < 60_000) return cached
    const [scores, news] = await Promise.allSettled([
      fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard', {
        signal: AbortSignal.timeout(10_000)
      }).then(async (response) => {
        if (!response.ok) throw new Error(`Scoreboard HTTP ${response.status}`)
        return parseScoreboard(await response.json())
      }),
      rss.getFeed('premier-league')
    ])
    cached = {
      matches: scores.status === 'fulfilled' ? scores.value : [],
      headlines: news.status === 'fulfilled' ? news.value.items.slice(0, 5) : [],
      fetchedAt: new Date().toISOString(),
      scoresUnavailable: scores.status === 'rejected',
      headlinesUnavailable: news.status === 'rejected'
    }
    return cached
  }
  return { get }
}
