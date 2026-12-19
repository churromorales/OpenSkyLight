import type { NewsItemDto } from './rss'

export interface LeagueMatch {
  id: string
  date: string
  home: string
  away: string
  homeScore: string | null
  awayScore: string | null
  state: 'pre' | 'in' | 'post'
  status: string
}

export interface PremierLeagueDetails {
  matches: LeagueMatch[]
  headlines: NewsItemDto[]
  fetchedAt: string
  scoresUnavailable: boolean
  headlinesUnavailable: boolean
}
