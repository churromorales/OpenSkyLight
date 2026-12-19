import type { NewsItemDto } from '@shared/rss'

export function premierLeagueUpdateText(story: NewsItemDto | null | undefined, isPending: boolean): string {
  if (story?.title) return story.title
  return isPending ? 'Loading league news…' : 'No update available right now.'
}
