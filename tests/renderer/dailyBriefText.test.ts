import { describe, expect, it } from 'vitest'
import type { NewsItemDto } from '../../src/shared/rss'
import { premierLeagueUpdateText } from '../../src/renderer/src/features/home/dailyBriefText'

describe('Premier League daily brief text', () => {
  it('shows a loading message while the brief is pending', () => {
    expect(premierLeagueUpdateText(null, true)).toBe('Loading league news…')
  })

  it('shows an unavailable message after a feed returns no story', () => {
    expect(premierLeagueUpdateText(null, false)).toBe('No update available right now.')
  })

  it('shows the feed headline when one is available', () => {
    const story: NewsItemDto = { title: 'League update', link: null, publishedAt: null }
    expect(premierLeagueUpdateText(story, false)).toBe('League update')
  })
})
