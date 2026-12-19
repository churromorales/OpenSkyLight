import { describe, expect, it } from 'vitest'
import { parseScoreboard } from '../../src/main/services/premierLeagueService'

const event = (state: string) => ({
  id: 'match', date: '2026-12-19T12:30:00Z',
  status: { type: { state, detail: 'Match status' } },
  competitions: [{ competitors: [
    { homeAway: 'away', team: { displayName: 'Away' }, score: '1' },
    { homeAway: 'home', team: { displayName: 'Home' }, score: '2' }
  ] }]
})

describe('Premier League scoreboard', () => {
  it('shows upcoming fixtures without presenting their placeholder scores as results', () => {
    expect(parseScoreboard({ events: [event('pre')] })[0]).toMatchObject({
      home: 'Home', away: 'Away', homeScore: null, awayScore: null, state: 'pre'
    })
  })
  it('maps live and final scores by home/away designation', () => {
    for (const state of ['in', 'post']) {
      expect(parseScoreboard({ events: [event(state)] })[0]).toMatchObject({
        home: 'Home', away: 'Away', homeScore: '2', awayScore: '1', state
      })
    }
  })
  it('skips malformed events and accepts an empty match window', () => {
    expect(parseScoreboard(null)).toEqual([])
    expect(parseScoreboard({ events: [null, {}, { ...event('pre'), date: 'bad' }] })).toEqual([])
  })
})
