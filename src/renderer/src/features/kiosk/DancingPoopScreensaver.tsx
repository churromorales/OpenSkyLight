import { useEffect, useRef, useState } from 'react'
import { DateTime } from 'luxon'
import { wordForDate } from '@shared/dailyBrief'
import { ZONE } from '../../stores/uiStore'
import { PoopCostumeOverlay, POOP_COSTUMES, SoccerGoalScene } from './PoopCostumes'

const DANCE_MOVES = ['dance', 'march', 'twerk', 'skip', 'hip-hop'] as const
const MOVE_INTERVAL_MS = 1800
const COSTUME_INTERVAL_MS = 5500

type DanceMove = (typeof DANCE_MOVES)[number]
type Position = { x: number; y: number; flip: 1 | -1 }
type WordPosition = { x: number; y: number }

function randomPosition(): Position {
  return {
    x: 7 + Math.random() * 86,
    y: 10 + Math.random() * 80,
    flip: Math.random() < 0.5 ? 1 : -1
  }
}

export function DancingPoopScreensaver({ onDismiss }: { onDismiss: () => void }) {
  const [reducedMotion, setReducedMotion] = useState(false)
  const [position, setPosition] = useState<Position>({ x: 15, y: 20, flip: 1 })
  const [move, setMove] = useState<DanceMove>('dance')
  const [costumeIndex, setCostumeIndex] = useState(0)
  const [wordPosition, setWordPosition] = useState<WordPosition | null>(null)
  const positionRef = useRef(position)
  const costumeCycle = useRef(0)
  const wordTimer = useRef<number | null>(null)
  const hideWordTimer = useRef<number | null>(null)
  const dailyWord = wordForDate(DateTime.now().setZone(ZONE).toISODate()!)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = (): void => setReducedMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (reducedMotion) return
    const interval = window.setInterval(() => {
      const next = randomPosition()
      positionRef.current = next
      setPosition(next)
      setMove((current) => DANCE_MOVES[(DANCE_MOVES.indexOf(current) + 1) % DANCE_MOVES.length])
    }, MOVE_INTERVAL_MS)
    return () => window.clearInterval(interval)
  }, [reducedMotion])

  useEffect(() => {
    if (reducedMotion) return
    const interval = window.setInterval(() => {
      costumeCycle.current += 1
      setCostumeIndex((current) => (current + 1) % POOP_COSTUMES.length)
    }, COSTUME_INTERVAL_MS)
    return () => window.clearInterval(interval)
  }, [reducedMotion])

  useEffect(() => {
    wordTimer.current = window.setTimeout(() => {
      const current = positionRef.current
      const side = current.flip > 0 ? 1 : -1
      setWordPosition({
        x: Math.max(22, Math.min(78, current.x + side * 16)),
        y: Math.max(20, Math.min(76, current.y + 9))
      })
      hideWordTimer.current = window.setTimeout(() => setWordPosition(null), 10_000)
    }, MOVE_INTERVAL_MS)
    return () => {
      if (wordTimer.current !== null) window.clearTimeout(wordTimer.current)
      if (hideWordTimer.current !== null) window.clearTimeout(hideWordTimer.current)
    }
  }, [])

  const costume = POOP_COSTUMES[costumeIndex]

  return (
    <div
      data-poop-screensaver
      data-costume-interval-ms={COSTUME_INTERVAL_MS}
      aria-hidden="true"
      className="dancing-poop-screensaver fixed inset-0 z-[80] cursor-none overflow-hidden"
      onPointerDown={onDismiss}
    >
      {costume === 'soccer' && <SoccerGoalScene position={position} cycle={costumeCycle.current} />}
      {wordPosition && (
        <div
          data-daily-word
          className="dancing-poop-word absolute"
          style={{ left: `${wordPosition.x}%`, top: `${wordPosition.y}%` }}
        >
          <span className="dancing-poop-word-label">📜 Word of the day</span>
          <strong data-word-value>{dailyWord.word}</strong>
          <span data-word-definition>{dailyWord.definition}</span>
        </div>
      )}
      <div
        data-poop-dancer
        data-poop-costume={costume}
        data-dance-move={move}
        className="dancing-poop-character absolute"
        style={{
          left: `${position.x}%`,
          top: `${position.y}%`,
          transform: `translate(-50%, -50%) scaleX(${position.flip})`
        }}
      >
        <div className="dancing-poop-figure absolute inset-0">
          <svg aria-hidden="true" viewBox="0 0 100 130" className="dancing-poop-limbs absolute inset-0 h-full w-full">
            <g className="poop-arm poop-arm-left">
              <path d="M31 58 9 45" />
            </g>
            <g className="poop-arm poop-arm-right">
              <path d="m69 58 22-13" />
            </g>
            <g className="poop-leg poop-leg-left">
              <path d="m39 72-10 47-8 2" />
            </g>
            <g className="poop-leg poop-leg-right">
              <path d="m61 72 11 47 8 2" />
            </g>
          </svg>
          <span className="dancing-poop-emoji">💩</span>
          <PoopCostumeOverlay key={costumeCycle.current} costume={costume} cycle={costumeCycle.current} />
        </div>
      </div>
    </div>
  )
}
