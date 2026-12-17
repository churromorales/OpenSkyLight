import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import Keyboard from 'react-simple-keyboard'
import 'react-simple-keyboard/build/css/index.css'

interface OskTarget {
  id: string
  inputMode?: 'text' | 'numeric'
  get: () => string
  set: (value: string) => void
}

interface OskState {
  target: OskTarget | null
  /** bumped when the focused input's value changes from physical typing */
  echo: number
  open(target: OskTarget): void
  close(): void
  /** close only if `id` is still the active target (used by input blur) */
  closeIf(id: string): void
  bump(): void
}

export const useOsk = create<OskState>((set) => ({
  target: null,
  echo: 0,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
  closeIf: (id) => set((s) => (s.target?.id === id ? { target: null } : {})),
  bump: () => set((s) => ({ echo: s.echo + 1 }))
}))

export function OskInput({
  value,
  onChange,
  placeholder,
  label,
  type = 'text',
  inputMode = 'text',
  autoFocus,
  className = ''
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
  type?: 'text' | 'password'
  inputMode?: 'text' | 'numeric'
  autoFocus?: boolean
  className?: string
}) {
  const id = useId()
  const valRef = useRef(value)
  const cbRef = useRef(onChange)
  const blurTimer = useRef<number | undefined>(undefined)
  valRef.current = value
  cbRef.current = onChange
  const { open, bump, target } = useOsk()

  // The input owns its keyboard session. Unrelated dialogs mounting or closing
  // must not dismiss it, and removing this input must not leave a stale target.
  useEffect(() => () => {
    window.clearTimeout(blurTimer.current)
    useOsk.getState().closeIf(id)
  }, [id])

  return (
    <input
      type={type}
      aria-label={label}
      inputMode={inputMode}
      value={value}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onFocus={() => {
        window.clearTimeout(blurTimer.current)
        open({ id, inputMode, get: () => valRef.current, set: (v) => cbRef.current(v) })
      }}
      onBlur={() => {
        // Let the outside tap finish before closing and reflowing the form.
        // Refocusing this input cancels its pending dismissal.
        blurTimer.current = window.setTimeout(() => useOsk.getState().closeIf(id), 150)
      }}
      onChange={(e) => {
        onChange(e.target.value)
        if (target?.id === id) bump()
      }}
      className={`min-h-14 w-full rounded-2xl border-2 border-line bg-card px-4 text-xl font-semibold text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none ${className}`}
    />
  )
}

const LAYOUTS = {
  default: [
    'q w e r t y u i o p',
    'a s d f g h j k l',
    "{shift} z x c v b n m ' {bksp}",
    '{numbers} {space} {done}'
  ],
  shift: [
    'Q W E R T Y U I O P',
    'A S D F G H J K L',
    '{shift} Z X C V B N M ! {bksp}',
    '{numbers} {space} {done}'
  ],
  numbers: ['1 2 3 4 5 6 7 8 9 0', '- / : ; ( ) $ & @ "', '{shift} . , ? ! # % + {bksp}', '{abc} {space} {done}']
}

const DISPLAY = {
  '{bksp}': '⌫',
  '{shift}': '⇧',
  '{space}': ' ',
  '{done}': 'Done',
  '{numbers}': '123',
  '{abc}': 'ABC'
}

/** Bottom-anchored on-screen keyboard, shown whenever an OskInput has focus. */
export function OskTray() {
  const { target, close, echo } = useOsk()
  const isOpen = target !== null
  const trayRef = useRef<HTMLDivElement>(null)
  const keyboardRef = useRef<{ setInput: (v: string) => void } | null>(null)
  const [layout, setLayout] = useState<'default' | 'shift' | 'numbers'>('default')

  // Reserve the actual tray height so sheets and the main view can scroll
  // fields and action buttons fully above the keyboard.
  useLayoutEffect(() => {
    const tray = trayRef.current
    if (!isOpen || !tray) return
    const root = document.documentElement
    const measure = (): void => {
      root.style.setProperty('--osk-height', `${tray.getBoundingClientRect().height}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(tray)
    const frame = requestAnimationFrame(() => {
      if (document.activeElement instanceof HTMLInputElement) {
        document.activeElement.scrollIntoView({ block: 'nearest' })
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      root.style.removeProperty('--osk-height')
    }
  }, [isOpen])

  useEffect(() => {
    if (target) keyboardRef.current?.setInput(target.get())
    setLayout(target?.inputMode === 'numeric' ? 'numbers' : 'default')
  }, [target?.id, echo, target])

  if (!target) return null

  return (
    <div
      ref={trayRef}
      className="osl-osk-tray fixed inset-x-0 bottom-0 z-[60] border-t border-line bg-paper/95 px-3 pt-3 pb-4 shadow-float backdrop-blur-md"
      onClick={(event) => {
        // Keys fire on pointerdown. Wait until click to remove the tray so
        // the same touch cannot land on Save/Cancel underneath it.
        if ((event.target as HTMLElement).closest('[data-skbtn="{done}"]')) {
          ;(document.activeElement as HTMLElement | null)?.blur()
          close()
        }
      }}
    >
      <div className="mx-auto max-w-4xl">
        <Keyboard
          keyboardRef={(r) => (keyboardRef.current = r)}
          theme="hg-theme-default osl-keyboard"
          layout={LAYOUTS}
          layoutName={layout}
          display={DISPLAY}
          preventMouseDownDefault
          stopMouseDownPropagation
          onChange={(input: string) => target.set(input)}
          onKeyPress={(button: string) => {
            if (button === '{shift}') setLayout((l) => (l === 'shift' ? 'default' : 'shift'))
            else if (button === '{numbers}') setLayout('numbers')
            else if (button === '{abc}') setLayout('default')
            else if (button !== '{done}' && layout === 'shift') setLayout('default')
          }}
        />
      </div>
    </div>
  )
}
