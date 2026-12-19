import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { ipcInvoke } from '../../api/client'
import type { NewsItemDto } from '@shared/rss'
import { usePressDragScroll } from '../../lib/usePressDragScroll'

export function PremierLeagueDialog({ onClose, topic = 'league' }: { onClose: () => void; topic?: 'league' | 'newsround' }) {
  const kidsNews = topic === 'newsround'
  const dialogRef = useRef<HTMLDivElement>(null)
  const dragScroll = usePressDragScroll()
  const [article, setArticle] = useState<NewsItemDto | null>(null)
  const articleQuery = useQuery({
    queryKey: ['newsArticle', article?.link],
    queryFn: () => ipcInvoke('dailyBrief:article', { url: article!.link! }),
    enabled: !!article?.link,
    staleTime: 15 * 60_000
  })
  const openArticle = (headline: NewsItemDto): void => {
    setArticle(headline)
    dialogRef.current?.scrollTo({ top: 0 })
  }
  const { data, isPending, isError } = useQuery({
    queryKey: [kidsNews ? 'newsroundDetails' : 'premierLeagueDetails'],
    queryFn: async () => {
      if (!kidsNews) return ipcInvoke('dailyBrief:premierLeague', undefined)
      const feed = await ipcInvoke('rss:getFeed', { feedId: 'newsround' })
      return {
        matches: [],
        headlines: feed.items.filter((item) => item.link?.includes('/newsround/articles/')).slice(0, 5),
        fetchedAt: feed.fetchedAt, scoresUnavailable: false, headlinesUnavailable: false
      }
    },
    refetchInterval: 60_000
  })
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    const keydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') {
        const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]')
        if (!controls?.length) return
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
          event.preventDefault(); last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first.focus()
        }
      }
    }
    window.addEventListener('keydown', keydown)
    return () => { window.removeEventListener('keydown', keydown); previous?.focus() }
  }, [onClose])
  return createPortal(
    <div className="league-dialog-backdrop" data-league-backdrop onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="league-dialog" ref={dialogRef} {...dragScroll} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="league-dialog-title">
        <header><div><span className="home-brief-label">{kidsNews ? 'BBC Newsround' : 'Football'}</span><h2 id="league-dialog-title">{kidsNews ? 'Kid-safe news' : 'Premier League'}</h2></div><button type="button" onClick={onClose} aria-label={kidsNews ? 'Close kid-safe news' : 'Close Premier League'}>✕</button></header>
        {article ? <section className="news-article">
          <button type="button" className="news-article-back" onClick={() => { setArticle(null); dialogRef.current?.scrollTo({ top: 0 }) }}>‹ Back to headlines</button>
          <h3>{article.title}</h3>
          {articleQuery.isPending ? <p>Loading article…</p> : articleQuery.isError ? <p>{articleQuery.error.message || 'This article is unavailable right now.'}</p> : articleQuery.data?.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          <footer>{kidsNews ? 'BBC Newsround' : 'BBC Sport'}</footer>
        </section> : isPending ? <p>{kidsNews ? 'Loading headlines…' : 'Loading scores and headlines…'}</p> : isError ? <p>Updates are unavailable right now. Please try again shortly.</p> : <>
          {!kidsNews && <section><h3>Scores &amp; fixtures</h3>
            {data?.matches.length ? <div className="league-match-list">{data.matches.map((match) => <article className="league-match" key={match.id}>
              <div className="league-match-status">{match.state === 'pre' ? DateTime.fromISO(match.date).toLocal().toFormat('ccc, LLL d · h:mm a') : match.status}</div>
              <div><strong>{match.home}</strong><b>{match.state === 'pre' ? 'vs' : `${match.homeScore ?? '–'} – ${match.awayScore ?? '–'}`}</b><strong>{match.away}</strong></div>
            </article>)}</div> : <p>{data?.scoresUnavailable ? 'Scores are unavailable right now.' : 'No matches scheduled in the current match window.'}</p>}
          </section>}
          <section><h3>Latest headlines</h3><div className="league-headlines">{data?.headlines.map((headline, index) => <button type="button" disabled={!headline.link} onClick={() => openArticle(headline)} key={headline.link ?? index}><span>{index + 1}</span><div><strong>{headline.title}</strong>{headline.publishedAt && <small>{DateTime.fromISO(headline.publishedAt).toLocal().toFormat('ccc, LLL d')}</small>}</div></button>)}</div>{!data?.headlines.length && <p>Headlines are unavailable right now.</p>}</section>
          <footer>{kidsNews ? 'Headlines: BBC Newsround' : 'Scores and fixtures: ESPN · Headlines: BBC Sport'}</footer>
        </>}
      </div>
    </div>, document.body
  )
}
