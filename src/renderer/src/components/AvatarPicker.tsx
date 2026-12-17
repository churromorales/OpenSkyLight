import { useEffect, useState } from 'react'
import {
  AVATAR_CHARACTERS, AVATAR_COLORS, AVATAR_DECORATIONS, AVATAR_EXPRESSIONS,
  AVATAR_GLASSES, AVATAR_HAIR, AVATAR_HATS, AVATAR_OUTFITS, DEFAULT_AVATAR,
  type AvatarConfig
} from '@shared/avatar'
import { AvatarFace } from './AvatarFace'
import { BigButton, Dialog } from './ui'

type PickerTab = 'Character' | 'Style' | 'Accessories'
const LABELS: Record<string, string> = {
  person: 'Person', cat: 'Cat', dog: 'Dog', bunny: 'Bunny', fox: 'Fox', bear: 'Bear',
  panda: 'Panda', frog: 'Frog', unicorn: 'Unicorn', robot: 'Robot',
  short: 'Short', bob: 'Bob', curls: 'Curls', mohawk: 'Mohawk', buns: 'Buns',
  tee: 'T-shirt', hoodie: 'Hoodie', overalls: 'Overalls', dress: 'Dress',
  santa: 'Santa hat', elf: 'Elf hat', pumpkin: 'Pumpkin hat', witch: 'Witch hat',
  party: 'Party hat', crown: 'Crown', beanie: 'Cozy beanie', flowers: 'Flower crown',
  round: 'Round glasses', sunglasses: 'Sunglasses', hearts: 'Heart glasses',
  stars: 'Star cheeks', freckles: 'Freckles', smile: 'Smile', grin: 'Big grin', wink: 'Wink'
}

function ColorChoices({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <h4 className="mb-2 text-base font-extrabold">{label}</h4>
      <div className="flex flex-wrap gap-1.5">
        {AVATAR_COLORS.map((color) => (
          <button
            key={color.value}
            type="button"
            aria-label={color.label}
            aria-pressed={value === color.value}
            onClick={() => onChange(color.value)}
            className={`pressable flex h-12 w-12 items-center justify-center rounded-full border-2 ${value === color.value ? 'border-ink ring-2 ring-accent ring-offset-2 ring-offset-card' : 'border-line'}`}
            style={{ backgroundColor: color.value }}
          >
            {value === color.value && <span className="rounded-full bg-white/90 px-1 text-sm font-black text-stone-800">✓</span>}
          </button>
        ))}
        <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-paper-deep px-3 text-sm font-bold">
          Custom
          <input aria-label={`Custom ${label.toLowerCase()}`} type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-8 w-8 cursor-pointer" />
        </label>
      </div>
    </div>
  )
}

export function AvatarPicker({
  open, value, name, color, onClose, onApply
}: {
  open: boolean
  value: AvatarConfig | null
  name: string
  color: string
  onClose: () => void
  onApply: (avatar: AvatarConfig) => void
}) {
  const [draft, setDraft] = useState<AvatarConfig>(value ?? DEFAULT_AVATAR)
  const [tab, setTab] = useState<PickerTab>('Character')
  useEffect(() => {
    if (open) {
      setDraft({ ...(value ?? DEFAULT_AVATAR) })
      setTab('Character')
    }
  }, [open, value])

  const change = <Key extends keyof AvatarConfig>(key: Key, next: AvatarConfig[Key]): void =>
    setDraft((current) => ({ ...current, [key]: next }))

  const surprise = (): void => {
    const pick = <Choice,>(choices: readonly Choice[]): Choice => choices[Math.floor(Math.random() * choices.length)]
    setDraft({
      character: pick(AVATAR_CHARACTERS),
      bodyColor: pick(AVATAR_COLORS).value,
      hair: pick(AVATAR_HAIR),
      hairColor: pick(AVATAR_COLORS).value,
      outfit: pick(AVATAR_OUTFITS),
      outfitColor: pick(AVATAR_COLORS).value,
      hat: pick(AVATAR_HATS),
      glasses: pick(AVATAR_GLASSES),
      decoration: pick(AVATAR_DECORATIONS),
      expression: pick(AVATAR_EXPRESSIONS)
    })
  }

  const options = <Key extends 'character' | 'hair' | 'outfit' | 'hat' | 'glasses' | 'decoration' | 'expression'>(
    key: Key,
    choices: readonly AvatarConfig[Key][],
    label: string,
    noneLabel = 'None'
  ) => (
    <div role="group" aria-label={label}>
      <h4 className="mb-2 text-base font-extrabold">{label}</h4>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {choices.map((choice) => {
          const option = { ...draft, [key]: choice }
          const selected = draft[key] === choice
          const title = choice === 'none' ? noneLabel : key === 'decoration' && choice === 'hearts' ? 'Heart cheeks' : LABELS[choice]
          return (
            <button
              key={choice}
              type="button"
              aria-label={title}
              aria-pressed={selected}
              onClick={() => change(key, choice)}
              className={`pressable flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-sm font-bold ${selected ? 'border-accent bg-accent-soft text-ink' : 'border-transparent bg-paper-deep/60 text-ink-soft'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: color }}>
                <AvatarFace person={{ name, color, avatar: option }} />
              </span>
              <span>{title}</span>
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <Dialog open={open} onClose={onClose} title="Make an avatar" wide>
      <div className="grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="flex flex-col items-center gap-3 self-start rounded-3xl bg-paper-deep/60 p-5 sm:sticky sm:top-0">
          <span
            className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-full shadow-card ring-4 ring-card"
            data-avatar-preview
            style={{ backgroundColor: color }}
          >
            <AvatarFace person={{ name, color, avatar: draft }} />
          </span>
          <span className="font-display text-2xl font-semibold">{name || 'Your avatar'}</span>
          <p className="text-center text-sm font-semibold text-ink-soft">A Santa cat? A mint-green robot? Make it yours.</p>
          <button type="button" onClick={surprise} className="pressable min-h-12 rounded-full bg-card px-5 text-base font-extrabold shadow-card">
            🎲 Surprise me
          </button>
        </aside>
        <div className="min-w-0">
          <div className="sticky top-0 z-10 mb-4 flex gap-1 rounded-2xl bg-paper-deep p-1 shadow-card" role="group" aria-label="Avatar sections">
            {(['Character', 'Style', 'Accessories'] as const).map((section) => (
              <button
                key={section}
                type="button"
                aria-pressed={tab === section}
                onClick={() => setTab(section)}
                className={`pressable min-h-12 min-w-0 flex-1 rounded-xl px-2 text-sm font-extrabold ${tab === section ? 'bg-card text-ink shadow-card' : 'text-ink-soft'}`}
              >
                {section}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-5">
            {tab === 'Character' && options('character', AVATAR_CHARACTERS, 'Pick your character')}
            {tab === 'Style' && (
              <>
                <ColorChoices label="Character color" value={draft.bodyColor} onChange={(next) => change('bodyColor', next)} />
                {draft.character === 'person' && options('hair', AVATAR_HAIR, 'Hairstyle', 'No hair')}
                {['person', 'dog', 'unicorn'].includes(draft.character) && (
                  <ColorChoices label={draft.character === 'person' ? 'Hair color' : 'Details color'} value={draft.hairColor} onChange={(next) => change('hairColor', next)} />
                )}
                {options('outfit', AVATAR_OUTFITS, 'Outfit')}
                <ColorChoices label="Outfit color" value={draft.outfitColor} onChange={(next) => change('outfitColor', next)} />
                {options('expression', AVATAR_EXPRESSIONS, 'Expression')}
              </>
            )}
            {tab === 'Accessories' && (
              <>
                {options('hat', AVATAR_HATS, 'Hats & holidays', 'No hat')}
                {options('glasses', AVATAR_GLASSES, 'Glasses', 'No glasses')}
                {options('decoration', AVATAR_DECORATIONS, 'Little extras', 'No decorations')}
              </>
            )}
          </div>
        </div>
      </div>
      <div className="sticky -bottom-6 mt-5 flex flex-wrap justify-end gap-3 border-t border-line bg-card py-4">
        <BigButton variant="ghost" onClick={onClose}>Cancel avatar</BigButton>
        <BigButton onClick={() => onApply(draft)}>Use this avatar</BigButton>
      </div>
    </Dialog>
  )
}
