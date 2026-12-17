import { useState } from 'react'
import { DateTime } from 'luxon'
import type { DayChoreDto, PersonDto, RecurrenceInput } from '@shared/types'
import { useBalances, useChoreMutations, useChoresDay, usePeople } from '../../api/hooks'
import { useUi, ZONE } from '../../stores/uiStore'
import { isToday, textOn } from '../../lib/format'
import { AvatarFace } from '../../components/AvatarFace'
import { CheckIcon, MoonIcon, PlusIcon, SunIcon } from '../../components/icons'
import { BigButton, Dialog, FieldLabel, SegmentedControl, Toggle } from '../../components/ui'
import { OskInput } from '../../components/Osk'
import { RewardsDialog } from './RewardsDialog'

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function StarBadge({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-2.5 py-1 text-sm font-extrabold text-sun-deep">
      <span aria-hidden>★</span>
      {count}
    </span>
  )
}

function ChoreRow({
  chore,
  person,
  date,
  canCheck,
  onClaim
}: {
  chore: DayChoreDto
  person: PersonDto | null
  date: string
  canCheck: boolean
  onClaim?: () => void
}) {
  const mutations = useChoreMutations()
  const claimable = chore.upForGrabs && !chore.completed
  const toggle = (): void => {
    if (!canCheck) return
    if (claimable) {
      onClaim?.()
    } else if (chore.completed && chore.personId) {
      mutations.uncomplete.mutate({ choreId: chore.choreId, date, personId: chore.personId })
    } else if (chore.personId) {
      mutations.complete.mutate({ choreId: chore.choreId, date, personId: chore.personId })
    }
  }
  return (
    <button
      type="button"
      aria-label={claimable ? `Claim ${chore.title}` : `${chore.completed ? 'Uncheck' : 'Complete'} ${chore.title}`}
      onClick={toggle}
      disabled={!canCheck}
      className={`pressable flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-card disabled:opacity-60 ${
        chore.completed ? 'opacity-75' : ''
      }`}
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] transition-colors"
        style={{
          borderColor: person?.color ?? 'var(--color-accent)',
          backgroundColor: chore.completed && person ? person.color : 'transparent'
        }}
      >
        {chore.completed && person
          ? <CheckIcon size={24} className="animate-pop" style={{ color: textOn(person.color) }} />
          : claimable && <PlusIcon size={22} className="text-accent" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-lg font-bold ${chore.completed ? 'text-ink-faint line-through' : ''}`}>
          {chore.title}
        </span>
        {chore.description && (
          <span className="block line-clamp-2 text-sm font-semibold text-ink-faint">{chore.description}</span>
        )}
      </span>
      {chore.starsValue > 0 && <StarBadge count={chore.starsValue} />}
    </button>
  )
}

function UpForGrabsColumn({
  chores,
  date,
  canCheck,
  onClaim
}: {
  chores: DayChoreDto[]
  date: string
  canCheck: boolean
  onClaim: (chore: DayChoreDto) => void
}) {
  const groups = [
    { key: 'morning', label: 'Morning', Icon: SunIcon, items: chores.filter((c) => c.routine === 'morning') },
    { key: 'anytime', label: 'Anytime', Icon: null, items: chores.filter((c) => c.routine === null) },
    { key: 'evening', label: 'Evening', Icon: MoonIcon, items: chores.filter((c) => c.routine === 'evening') }
  ].filter((group) => group.items.length > 0)

  return (
    <div className="flex min-h-0 w-80 shrink-0 flex-col rounded-card border-2 border-dashed border-accent/40 bg-accent-soft/40 p-3">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <PlusIcon size={26} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xl font-bold">Up for Grabs</div>
          <div className="text-sm font-bold text-ink-faint">Anyone can claim a chore</div>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.key} className="flex flex-col gap-2">
            <div className="mt-1 flex items-center gap-1.5 px-1 text-sm font-extrabold tracking-wide text-ink-faint uppercase">
              {group.Icon && <group.Icon size={15} />}
              {group.label}
            </div>
            {group.items.map((chore) => (
              <ChoreRow
                key={chore.choreId}
                chore={chore}
                person={null}
                date={date}
                canCheck={canCheck}
                onClaim={() => onClaim(chore)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function PersonColumn({ person, chores, date, canCheck }: { person: PersonDto; chores: DayChoreDto[]; date: string; canCheck: boolean }) {
  const { data: balances = [] } = useBalances()
  const balance = balances.find((b) => b.personId === person.id)?.balance ?? 0
  const groups: { key: string; label: string | null; Icon: typeof SunIcon | null; items: DayChoreDto[] }[] = [
    { key: 'morning', label: 'Morning', Icon: SunIcon, items: chores.filter((c) => c.routine === 'morning') },
    { key: 'anytime', label: null, Icon: null, items: chores.filter((c) => c.routine === null) },
    { key: 'evening', label: 'Evening', Icon: MoonIcon, items: chores.filter((c) => c.routine === 'evening') }
  ].filter((g) => g.items.length > 0)
  const doneCount = chores.filter((c) => c.completed).length

  return (
    <div className="flex min-h-0 w-80 shrink-0 flex-col rounded-card bg-paper-deep/40 p-3">
      <div className="mb-3 flex items-center gap-3">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-full text-base font-extrabold"
          style={{ backgroundColor: person.color, color: textOn(person.color) }}
        >
          <AvatarFace person={person} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xl font-bold">{person.name}</div>
          <div className="text-sm font-bold text-ink-faint">
            {doneCount}/{chores.length} done
          </div>
        </div>
        <StarBadge count={balance} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {groups.map((g) => (
          <div key={g.key} className="flex flex-col gap-2">
            {g.label && (
              <div className="mt-1 flex items-center gap-1.5 px-1 text-sm font-extrabold tracking-wide text-ink-faint uppercase">
                {g.Icon && <g.Icon size={15} />}
                {g.label}
              </div>
            )}
            {g.items.map((c) => (
              <ChoreRow key={c.choreId} chore={c} person={person} date={date} canCheck={canCheck} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChoresView() {
  const focusedDate = useUi((s) => s.focusedDate)
  const hiddenPeople = useUi((s) => s.hiddenPeople)
  const setSettingsOpen = useUi((s) => s.setSettingsOpen)
  const { data: people = [] } = usePeople()
  const { data: chores = [] } = useChoresDay(focusedDate)
  const [rewardsOpen, setRewardsOpen] = useState(false)
  const [addChoreOpen, setAddChoreOpen] = useState(false)
  const [claimingChore, setClaimingChore] = useState<DayChoreDto | null>(null)
  const day = DateTime.fromISO(focusedDate, { zone: ZONE })
  // checking off chores for other days is allowed only for today and the past
  const canCheck = focusedDate <= DateTime.now().setZone(ZONE).toISODate()!

  const byPerson = new Map<string, DayChoreDto[]>()
  const upForGrabs = chores.filter((chore) => chore.upForGrabs && !chore.completed)
  for (const c of chores) {
    if (!c.personId) continue
    const arr = byPerson.get(c.personId) ?? []
    arr.push(c)
    byPerson.set(c.personId, arr)
  }
  const columns = people.filter((p) => !hiddenPeople.includes(p.id) && byPerson.has(p.id))

  return (
    <div className="flex h-full flex-col px-6 pb-6">
      <div className="animate-rise mb-4 flex items-end gap-4">
        <div className="flex-1">
          <div className="font-display text-4xl">
            {isToday(focusedDate) ? "Today's chores" : `Chores · ${day.toFormat('cccc, LLL d')}`}
          </div>
        </div>
        <BigButton variant="ghost" onClick={() => setRewardsOpen(true)}>
          ★ Rewards
        </BigButton>
      </div>

      {columns.length === 0 && upForGrabs.length === 0 ? (
        <div className="animate-rise mt-16 flex flex-col items-center gap-4 text-center">
          <div className="font-display text-3xl text-ink-faint">No chores for this day</div>
          <p className="max-w-md text-base font-semibold text-ink-soft">
            Parents can set up routines and chores in Settings → Chores.
          </p>
          <BigButton variant="ghost" onClick={() => setSettingsOpen(true)}>
            Open settings
          </BigButton>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 justify-center gap-4 overflow-x-auto">
          {upForGrabs.length > 0 && (
            <div className="animate-rise flex min-h-0">
              <UpForGrabsColumn chores={upForGrabs} date={focusedDate} canCheck={canCheck} onClaim={setClaimingChore} />
            </div>
          )}
          {columns.map((person, i) => (
            <div key={person.id} className="animate-rise flex min-h-0" style={{ animationDelay: `${i * 60}ms` }}>
              <PersonColumn person={person} chores={byPerson.get(person.id)!} date={focusedDate} canCheck={canCheck} />
            </div>
          ))}
        </div>
      )}

      <ClaimChoreDialog chore={claimingChore} people={people} date={focusedDate} onClose={() => setClaimingChore(null)} />
      <RewardsDialog open={rewardsOpen} onClose={() => setRewardsOpen(false)} />
      <button
        type="button"
        aria-label="Add chore"
        title="Add chore"
        onClick={() => setAddChoreOpen(true)}
        className="pressable fixed right-6 bottom-6 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-float"
      >
        <PlusIcon size={22} />
      </button>
      {addChoreOpen && <AddChoreDialog people={people} initialDate={focusedDate} onClose={() => setAddChoreOpen(false)} />}
    </div>
  )
}

function AddChoreDialog({ people, initialDate, onClose }: { people: PersonDto[]; initialDate: string; onClose: () => void }) {
  const mutations = useChoreMutations()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [anchorDate, setAnchorDate] = useState(initialDate)
  const [deadlineDate, setDeadlineDate] = useState('')
  const [repeats, setRepeats] = useState(false)
  const [repeatFrequency, setRepeatFrequency] = useState<'daily' | 'weekly'>('daily')
  const [weekdays, setWeekdays] = useState<number[]>([DateTime.fromISO(initialDate, { zone: ZONE }).weekday - 1])
  const [upForGrabs, setUpForGrabs] = useState(false)
  const [personIds, setPersonIds] = useState<string[]>(people[0] ? [people[0].id] : [])

  const toggleAssignmentMode = (mode: 'assign' | 'grabs'): void => {
    const isUpForGrabs = mode === 'grabs'
    setUpForGrabs(isUpForGrabs)
    if (isUpForGrabs) setPersonIds([])
    else if (personIds.length === 0 && people[0]) setPersonIds([people[0].id])
  }

  const save = (): void => {
    if (!title.trim() || !people.length || (!upForGrabs && !personIds.length) || (repeats && repeatFrequency === 'weekly' && !weekdays.length)) return
    const recurrence: RecurrenceInput | null = !repeats
      ? null
      : repeatFrequency === 'daily'
        ? { freq: 'daily' }
        : { freq: 'weekly', byWeekdays: weekdays }
    mutations.create.mutate(
      {
        title: title.trim(),
        description: description.trim() || null,
        ...(upForGrabs ? { upForGrabs: true } : { upForGrabs: false, personIds }),
        starsValue: 1,
        recurrence,
        anchorDate,
        deadlineDate: deadlineDate || null,
        routine: null
      },
      { onSuccess: onClose }
    )
  }

  const valid =
    !!title.trim() &&
    people.length > 0 &&
    (upForGrabs || personIds.length > 0) &&
    (!repeats || repeatFrequency !== 'weekly' || weekdays.length > 0)

  return (
    <Dialog open onClose={onClose} title="Add chore">
      <div className="flex flex-col gap-4">
        <div>
          <FieldLabel>Title</FieldLabel>
          <OskInput value={title} onChange={setTitle} placeholder="e.g. Make your bed" label="Title" autoFocus />
        </div>
        <div>
          <FieldLabel>Description</FieldLabel>
          <OskInput value={description} onChange={setDescription} placeholder="Optional details" label="Description" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Date</FieldLabel>
            <input
              aria-label="Date"
              type="date"
              value={anchorDate}
              onChange={(event) => setAnchorDate(event.target.value)}
              className="min-h-12 w-full rounded-xl border border-line bg-paper px-3 text-base font-semibold"
            />
          </div>
          <div>
            <FieldLabel>Due Date</FieldLabel>
            <input
              aria-label="Due Date"
              type="date"
              value={deadlineDate}
              min={anchorDate}
              onChange={(event) => setDeadlineDate(event.target.value)}
              className="min-h-12 w-full rounded-xl border border-line bg-paper px-3 text-base font-semibold"
            />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <FieldLabel>Repeats</FieldLabel>
          <Toggle checked={repeats} onChange={setRepeats} label="Repeats" />
        </div>
        {repeats && (
          <div className="flex flex-col gap-3">
            <SegmentedControl
              value={repeatFrequency}
              onChange={setRepeatFrequency}
              options={[
                { value: 'daily', label: 'Every day' },
                { value: 'weekly', label: 'Weekly' }
              ]}
            />
            {repeatFrequency === 'weekly' && (
              <div className="flex justify-between gap-1">
                {WEEKDAY_SHORT.map((label, weekday) => {
                  const selected = weekdays.includes(weekday)
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setWeekdays(selected ? weekdays.filter((day) => day !== weekday) : [...weekdays, weekday].sort())}
                      className={`pressable flex h-11 min-w-0 flex-1 items-center justify-center rounded-full text-sm font-extrabold ${
                        selected ? 'bg-accent text-white' : 'bg-paper-deep text-ink-soft'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
        <div className="flex flex-col gap-3">
          <SegmentedControl
            value={upForGrabs ? 'grabs' : 'assign'}
            onChange={toggleAssignmentMode}
            options={[
              { value: 'assign', label: 'Assign' },
              { value: 'grabs', label: 'Up for Grabs' }
            ]}
          />
          {upForGrabs ? (
            <p className="text-sm font-semibold text-ink-soft">Anyone can claim this chore.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {people.map((person) => {
                const selected = personIds.includes(person.id)
                return (
                  <button
                    key={person.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setPersonIds(selected ? personIds.filter((id) => id !== person.id) : [...personIds, person.id])
                    }
                    className={`pressable flex items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1 text-sm font-extrabold ${
                      selected ? 'border-transparent' : 'border-line bg-card text-ink-soft'
                    }`}
                    style={selected ? { backgroundColor: person.color, color: textOn(person.color) } : undefined}
                  >
                    <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-paper/70">
                      <AvatarFace person={person} />
                    </span>
                    {person.name}
                  </button>
                )
              })}
            </div>
          )}
          {!people.length && <p className="text-sm font-semibold text-ink-faint">Add a family member first.</p>}
        </div>
        <div className="mt-1 flex justify-end gap-3">
          <BigButton variant="ghost" onClick={onClose}>Cancel</BigButton>
          <BigButton onClick={save} disabled={!valid || mutations.create.isPending}>
            Add chore
          </BigButton>
        </div>
      </div>
    </Dialog>
  )
}

function ClaimChoreDialog({
  chore,
  people,
  date,
  onClose
}: {
  chore: DayChoreDto | null
  people: PersonDto[]
  date: string
  onClose: () => void
}) {
  const mutations = useChoreMutations()
  return (
    <Dialog open={chore !== null} onClose={onClose} title="Who completed it?">
      <p className="mb-4 text-base font-semibold text-ink-soft">
        {chore?.title} · ★ {chore?.starsValue ?? 0}
      </p>
      {people.length === 0 ? (
        <p className="py-6 text-center text-base font-semibold text-ink-soft">Add a family member before claiming this chore.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              disabled={mutations.complete.isPending}
              onClick={() => chore && mutations.complete.mutate(
                { choreId: chore.choreId, date, personId: person.id },
                { onSuccess: onClose }
              )}
              className="pressable flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-line bg-paper-deep/40 p-3 text-center disabled:opacity-40"
            >
              <span
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full"
                style={{ backgroundColor: person.color, color: textOn(person.color) }}
              >
                <AvatarFace person={person} />
              </span>
              <span className="text-base font-extrabold">{person.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="mt-4 flex justify-end">
        <BigButton variant="ghost" onClick={onClose}>Cancel</BigButton>
      </div>
    </Dialog>
  )
}
