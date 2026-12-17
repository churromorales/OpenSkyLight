import type { CSSProperties } from 'react'

export const POOP_COSTUMES = [
  'classic',
  'cowboy',
  'sombrero-guitar',
  'pink-tracksuit',
  'tank-top',
  'superhero',
  'astronaut',
  'chef',
  'disco',
  'soccer'
] as const

export type PoopCostume = (typeof POOP_COSTUMES)[number]

export function PoopCostumeOverlay({
  costume,
  cycle
}: {
  costume: PoopCostume
  cycle: number
}) {
  return (
    <div
      key={cycle}
      data-costume-layer
      data-costume-transition={cycle}
      className="poop-costume-transition absolute inset-0"
    >
      <svg aria-hidden="true" data-poop-costume={costume} viewBox="0 0 100 130" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id="cowboy-leather" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b77b3f" />
            <stop offset=".55" stopColor="#80512d" />
            <stop offset="1" stopColor="#56351f" />
          </linearGradient>
          <linearGradient id="sombrero-fabric" x1="0" y1="0" x2=".2" y2="1">
            <stop offset="0" stopColor="#ffe39a" />
            <stop offset=".52" stopColor="#d99c42" />
            <stop offset="1" stopColor="#a96728" />
          </linearGradient>
          <linearGradient id="velour-pink" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff95ca" />
            <stop offset=".42" stopColor="#e84e9e" />
            <stop offset=".7" stopColor="#ffb5d8" />
            <stop offset="1" stopColor="#b92f79" />
          </linearGradient>
          <linearGradient id="tank-white" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fffefb" />
            <stop offset=".55" stopColor="#e7e5e0" />
            <stop offset="1" stopColor="#c5c1b7" />
          </linearGradient>
          <linearGradient id="hero-cape" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff5b57" />
            <stop offset="1" stopColor="#a91932" />
          </linearGradient>
          <linearGradient id="space-glass" x1=".1" y1="0" x2=".8" y2="1">
            <stop offset="0" stopColor="#d9fbff" stopOpacity=".45" />
            <stop offset=".48" stopColor="#54b6d4" stopOpacity=".12" />
            <stop offset="1" stopColor="#d6f8ff" stopOpacity=".3" />
          </linearGradient>
          <linearGradient id="chef-cloth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".75" stopColor="#e8e6e1" />
            <stop offset="1" stopColor="#b8b5ae" />
          </linearGradient>
          <linearGradient id="disco-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff4b1" />
            <stop offset=".45" stopColor="#e7ad39" />
            <stop offset="1" stopColor="#9d5a1c" />
          </linearGradient>
          <linearGradient id="soccer-kit" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e8fff2" />
            <stop offset=".5" stopColor="#53b88b" />
            <stop offset="1" stopColor="#14664e" />
          </linearGradient>
        </defs>

        {costume === 'cowboy' && (
          <g className="costume-cowboy">
            <path d="M12 27Q50 16 88 27q-2 9-38 11Q14 36 12 27Z" fill="url(#cowboy-leather)" stroke="#4a2c1c" strokeWidth="2" />
            <path d="M34 25 39 9q11-8 22 0l5 16Z" fill="url(#cowboy-leather)" stroke="#4a2c1c" strokeWidth="2" />
            <path d="M18 27Q50 22 82 27" fill="none" stroke="#edbd63" strokeWidth="3" />
            <path d="M38 21q12 4 25 0" fill="none" stroke="#f7d28c" strokeWidth="1.5" />
            <circle cx="50" cy="27" r="2" fill="#f6dc9d" />
            <path d="M22 91q28 10 56 0" fill="none" stroke="#704422" strokeWidth="5" />
            {[9, 72].map((x, index) => (
              <g key={x} data-toy-revolver transform={`translate(${x} ${index ? 88 : 91}) rotate(${index ? 22 : -22})`}>
                <path d="M1 2h18q3 0 3 3v4H8L6 17H1l2-9H0V5q0-3 1-3Z" fill={index ? '#8e62ce' : '#42a0cd'} stroke="#27334c" strokeWidth="1.3" />
                <path d="M17 3h9v4h-9Z" fill="#ff8a4c" stroke="#9e4e37" strokeWidth="1" />
                <circle cx="12" cy="5" r="3" fill="#f6c94d" stroke="#39485c" strokeWidth="1" />
                <path d="M8 9 7 17" stroke="#27334c" strokeWidth="2.3" strokeLinecap="round" />
              </g>
            ))}
          </g>
        )}

        {costume === 'sombrero-guitar' && (
          <g className="costume-sombrero">
            <path d="M5 28Q50 12 95 28Q87 39 50 40Q13 39 5 28Z" fill="url(#sombrero-fabric)" stroke="#78451e" strokeWidth="2" />
            <path d="M34 27Q36 8 50 5Q64 8 66 27Z" fill="url(#sombrero-fabric)" stroke="#78451e" strokeWidth="2" />
            <path d="M10 29Q50 22 90 29" fill="none" stroke="#d84b39" strokeWidth="4" />
            <path d="M20 34Q50 40 80 34" fill="none" stroke="#21876c" strokeWidth="3" />
            <path d="m36 24 3-9m22 9-3-9" stroke="#f8e3a5" strokeWidth="1.5" />
            <g data-costume-guitar transform="translate(74 57) rotate(12)">
              <path d="M11 22c-7-2-11 3-9 9 1 3 4 4 7 3 4 6 12 4 13-2 4-2 4-9-1-11-2-1-5-1-7 1Z" fill="#bc7441" stroke="#633b2a" strokeWidth="1.5" />
              <circle cx="12" cy="27" r="4" fill="#f1d59d" stroke="#633b2a" strokeWidth="1" />
              <path d="m13 24 8-20 3 1-7 22" fill="#d4a163" stroke="#633b2a" strokeWidth="1.4" />
              <path d="m22 5 6-2 2 2-7 3Z" fill="#8c542f" />
              <path d="M10 19 20 5" stroke="#fff0cf" strokeWidth=".7" />
              <circle cx="12" cy="27" r="1" fill="#633b2a" />
            </g>
          </g>
        )}

        {costume === 'pink-tracksuit' && (
          <g className="costume-pink-tracksuit">
            <path d="M25 60Q50 48 75 60l7 31q-32 13-64 0Z" fill="url(#velour-pink)" stroke="#942a67" strokeWidth="2" />
            <path d="M27 62 17 70l7 19 8-3m41-24 10 8-7 19-8-3" fill="url(#velour-pink)" stroke="#942a67" strokeWidth="2" />
            <path d="M50 57v37" stroke="#ffe4f2" strokeWidth="2" />
            <path d="M31 66 37 88m32-22-6 22" stroke="#ffe5f2" strokeWidth="3" />
            <path d="M45 73h10" stroke="#fbe3a0" strokeWidth="2" />
            {[[34, 70], [43, 65], [57, 66], [66, 72], [38, 80], [61, 82], [49, 88]].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" fill="#fff2bd" stroke="#fff" strokeWidth=".5" />
            ))}
            <path d="M21 91q29 10 58 0" fill="none" stroke="#f5c1dc" strokeWidth="3" />
          </g>
        )}

        {costume === 'tank-top' && (
          <g className="costume-tank-top">
            <path d="m34 54 8-5 7 12h3l7-12 8 5 9 30q-26 9-51 0Z" fill="url(#tank-white)" stroke="#77766f" strokeWidth="1.6" />
            <path d="m42 51 4 10m12-10-4 10" stroke="#a4a097" strokeWidth="2" />
            {[67, 72, 77, 82].map((y) => <path key={y} d={`M34 ${y}q16 4 32 0`} fill="none" stroke="#c0bcb4" strokeWidth=".8" />)}
            <path d="M31 45q19 20 38 0" fill="none" stroke="url(#disco-gold)" strokeWidth="2.5" />
            <circle cx="50" cy="63" r="3" fill="url(#disco-gold)" stroke="#795528" strokeWidth="1" />
            <path d="m50 61 2 2-2 3-2-3Z" fill="#ffef9c" />
          </g>
        )}

        {costume === 'superhero' && (
          <g className="costume-superhero">
            <path d="M31 54 17 59 9 107 31 94l8-28m30-12 14 5 8 48-22-13-8-28" fill="url(#hero-cape)" stroke="#84243a" strokeWidth="2" />
            <path d="m50 66 5 9 10 1-7 7 2 10-10-5-9 5 2-10-7-7 10-1Z" fill="#f8d457" stroke="#9e6f29" strokeWidth="1.4" />
            <path d="M28 57q22-9 44 0" fill="none" stroke="#f7d25e" strokeWidth="3" />
            <path d="M17 60 12 91m71-31 5 31" stroke="#ffac81" strokeWidth="2" opacity=".8" />
          </g>
        )}

        {costume === 'astronaut' && (
          <g className="costume-astronaut">
            <rect x="17" y="52" width="10" height="27" rx="4" fill="#4293ad" stroke="#d9f7ff" strokeWidth="2" />
            <rect x="73" y="52" width="10" height="27" rx="4" fill="#4293ad" stroke="#d9f7ff" strokeWidth="2" />
            <circle cx="50" cy="39" r="37" fill="url(#space-glass)" stroke="#e4f8ff" strokeWidth="3" />
            <path d="M24 29Q32 8 50 5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
            <path d="M20 46Q50 56 80 46" fill="none" stroke="#c8f2ff" strokeWidth="2" opacity=".8" />
            <circle cx="76" cy="26" r="3" fill="#fff" opacity=".8" />
            <circle cx="81" cy="33" r="1.5" fill="#fff" opacity=".75" />
            <path d="M41 76h18v10H41Z" fill="#e9f6fa" stroke="#51879b" strokeWidth="1.5" />
          </g>
        )}

        {costume === 'chef' && (
          <g className="costume-chef">
            <path d="M34 27q-8-8 1-14 7-11 15 0 9-11 16 0 10 8 1 14Z" fill="url(#chef-cloth)" stroke="#a7a49d" strokeWidth="1.7" />
            <path d="M35 26h30v5H35Z" fill="#f5f2eb" stroke="#a7a49d" strokeWidth="1.4" />
            <path d="m35 59 30 0 7 37H28Z" fill="url(#chef-cloth)" stroke="#9c9991" strokeWidth="1.6" />
            <path d="M39 57v-6m22 6v-6" stroke="#f7f2e8" strokeWidth="4" />
            <path d="M72 66v24" stroke="#8c6137" strokeWidth="3" strokeLinecap="round" />
            <path d="M72 65c-7 0-7-11 0-11s7 11 0 11Z" fill="#d5b57a" stroke="#8c6137" strokeWidth="1.5" />
            <path d="M36 93q14 5 28 0" fill="none" stroke="#b8b3aa" strokeWidth="1.2" />
          </g>
        )}

        {costume === 'disco' && (
          <g className="costume-disco">
            <path d="M28 53q22-9 44 0l-4 8H32Z" fill="url(#disco-gold)" stroke="#795528" strokeWidth="1.5" />
            <path d="M30 56h16v9H31Zm24 0h16v9H55Z" fill="#212b49" stroke="#f7d973" strokeWidth="2" />
            <path d="M46 59h8" stroke="#f7d973" strokeWidth="2" />
            <path d="M31 70q19 10 38 0" fill="none" stroke="url(#disco-gold)" strokeWidth="3" />
            <circle cx="50" cy="81" r="5" fill="url(#disco-gold)" stroke="#8e5d27" strokeWidth="1.2" />
            <path d="m50 77 1.2 2.8 3 .3-2.2 2 .7 3-2.7-1.5-2.7 1.5.7-3-2.2-2 3-.3Z" fill="#fff2a2" />
            <path d="m18 41 2-5 2 5 5 2-5 2-2 5-2-5-5-2Zm61 12 1.5-4 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5Z" fill="#fff0a3" />
          </g>
        )}

        {costume === 'soccer' && (
          <g className="costume-soccer">
            <path d="M29 60q21-12 42 0l6 28q-27 10-54 0Z" fill="url(#soccer-kit)" stroke="#144f42" strokeWidth="2" />
            <path d="M43 55v35m14-35v35" stroke="#f1fff7" strokeWidth="3" opacity=".9" />
            <path d="M46 69h8v10h-8Z" fill="#fff" opacity=".9" />
            <g data-soccer-cleats>
              <path d="m39 115-10 5 2 5 17-1 2-6m13-3 10 5-2 5-17-1-2-6" fill="#eb513b" stroke="#692f2a" strokeWidth="1.5" />
              <path d="m30 122 18 1m5-1 18 1" stroke="#ffcf57" strokeWidth="1.6" />
            </g>
          </g>
        )}
      </svg>
      <span aria-hidden="true" className="poop-costume-sparkle">✦</span>
    </div>
  )
}

export function SoccerGoalScene({ position, cycle }: { position: { x: number; y: number }; cycle: number }) {
  const goalX = position.x < 52 ? 78 : 22
  const goalY = Math.max(28, Math.min(72, position.y + 8))
  const kickX = goalX - position.x
  const kickY = goalY - position.y
  const ballStyle = {
    left: `${position.x}%`,
    top: `${position.y + 4}%`,
    '--kick-x': `${kickX}vw`,
    '--kick-y': `${kickY}vh`
  } as CSSProperties

  return (
    <div data-soccer-scene data-cycle={cycle} aria-hidden="true" className="dancing-poop-soccer-scene absolute inset-0">
      <svg
        data-soccer-goal
        viewBox="0 0 240 150"
        className="soccer-goal absolute"
        style={{ left: `${goalX}%`, top: `${goalY}%` }}
      >
        <defs>
          <linearGradient id="goal-post" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".55" stopColor="#dbe7ed" />
            <stop offset="1" stopColor="#8ca0ad" />
          </linearGradient>
        </defs>
        <path d="m27 31 25-16h166v102H27Z" fill="rgba(227,244,255,.09)" stroke="rgba(229,244,255,.72)" strokeWidth="2" />
        <path d="M53 17v96m33-96v96m34-96v96m34-96v96m34-96v96M28 43h190M28 62h190M28 82h190M28 101h190" fill="none" stroke="rgba(236,246,250,.36)" strokeWidth="1.5" />
        <path d="M27 31v88h169V15H52M27 31l25-16m144 0 22 14v88l-22-4" fill="none" stroke="url(#goal-post)" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M31 119h168" stroke="rgba(0,0,0,.42)" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span data-goal-flash className="soccer-goal-flash absolute" style={{ left: `${goalX}%`, top: `${goalY}%` }}>
        GOAL!
      </span>
      <span data-soccer-ball className="soccer-ball absolute" style={ballStyle}>⚽</span>
    </div>
  )
}
