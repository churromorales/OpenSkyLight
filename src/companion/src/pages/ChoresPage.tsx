import { useState } from 'react'
import { DateTime } from 'luxon'
import type { ChoreCreateInput, ChoreDto, DayChoreDto, PersonDto } from '@shared/types'
import { useBalances, useChoreMutations, useChores, useChoresDay, usePeople } from '../api/hooks'
import { Card, CheckCircle, EmptyNote, GhostButton, PersonAvatar, PrimaryButton, TextInput } from '../components/ui'

type Repeat = 'once' | 'daily' | 'weekly'

export function ChoresPage() {
  const today = DateTime.now().toISODate()!
  const { data: dayChores = [], isPending } = useChoresDay(today)
  const { data: people = [] } = usePeople()
  const { data: balances = [] } = useBalances()
  const mutations = useChoreMutations()
  const [showForm, setShowForm] = useState(false)
  const [showManage, setShowManage] = useState(false)
  const [claimingChore, setClaimingChore] = useState<DayChoreDto | null>(null)
  const upForGrabs = dayChores.filter((chore) => chore.upForGrabs && !chore.completed)

  const balanceOf = (personId: string): number => balances.find((b) => b.personId === personId)?.balance ?? 0

  return (
    <div className="flex flex-col gap-4">
      {isPending && <EmptyNote>Loading…</EmptyNote>}
      {!isPending && dayChores.length === 0 && <EmptyNote>No chores today.</EmptyNote>}

      {upForGrabs.length > 0 && (
        <Card className="border-l-4 border-accent">
          <h2 className="mb-2 font-display text-xl font-semibold">Up for Grabs</h2>
          <p className="mb-2 text-sm font-semibold text-ink-soft">Anyone in the family can claim one.</p>
          {upForGrabs.map((chore) => (
            <button
              key={chore.choreId}
              type="button"
              onClick={() => setClaimingChore(chore)}
              className="pressable flex min-h-12 w-full items-center gap-3 border-b border-line/60 py-2 text-left last:border-0"
            >
              <span className="min-w-0 flex-1 truncate text-base font-bold">{chore.title}</span>
              {chore.starsValue > 0 && <span className="text-sm font-extrabold text-sun-deep">★ {chore.starsValue}</span>}
              <span className="rounded-full bg-accent-soft px-3 py-1 text-sm font-extrabold text-accent">Claim</span>
            </button>
          ))}
        </Card>
      )}

      {people
        .filter((p) => dayChores.some((c) => c.personId === p.id))
        .map((person) => {
          const theirs = dayChores.filter((c) => c.personId === person.id)
          const done = theirs.filter((c) => c.completed).length
          return (
            <Card key={person.id}>
              <div className="mb-1 flex items-center gap-2.5">
                <PersonAvatar name={person.name} color={person.color} avatar={person.avatar} />
                <h2 className="flex-1 truncate font-display text-xl font-semibold">{person.name}</h2>
                <span className="text-sm font-extrabold text-ink-faint">
                  {done}/{theirs.length} · ★ {balanceOf(person.id)}
                </span>
              </div>
              {theirs.map((chore) => (
                <div key={chore.choreId} className="flex items-center border-b border-line/60 last:border-0">
                  <CheckCircle
                    checked={chore.completed}
                    color={person.color}
                    onTap={() =>
                      chore.completed
                        ? mutations.uncomplete.mutate({ choreId: chore.choreId, date: today, personId: person.id })
                        : mutations.complete.mutate({ choreId: chore.choreId, date: today, personId: person.id })
                    }
                    label={`${chore.completed ? 'Uncheck' : 'Check off'} ${chore.title}`}
                  />
                  <span
                    className={`min-w-0 flex-1 truncate py-2 text-base font-semibold ${chore.completed ? 'text-ink-faint line-through' : ''}`}
                  >
                    {chore.title}
                  </span>
                  {chore.starsValue > 0 && (
                    <span className="shrink-0 text-sm font-extrabold text-ink-faint">★ {chore.starsValue}</span>
                  )}
                </div>
              ))}
            </Card>
          )
        })}

      {showForm ? (
        <NewChoreForm
          people={people}
          onCreate={(input) => {
            mutations.create.mutate(input)
            setShowForm(false)
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <GhostButton onClick={() => setShowForm(true)}>+ New chore</GhostButton>
      )}

      <GhostButton onClick={() => setShowManage((v) => !v)}>
        {showManage ? 'Hide all chores' : 'Manage all chores'}
      </GhostButton>
      {showManage && <ManageChores people={people} />}

      <ClaimChoreDialog chore={claimingChore} people={people} date={today} onClose={() => setClaimingChore(null)} />
    </div>
  )
}

function NewChoreForm({
  people,
  onCreate,
  onCancel
}: {
  people: PersonDto[]
  onCreate: (input: ChoreCreateInput) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState('')
  const [personIds, setPersonIds] = useState<string[]>(people[0] ? [people[0].id] : [])
  const [upForGrabs, setUpForGrabs] = useState(false)
  const [stars, setStars] = useState(1)
  const [repeat, setRepeat] = useState<Repeat>('daily')
  const today = DateTime.now()

  const submit = (): void => {
    if (!title.trim() || (!upForGrabs && !personIds.length)) return
    onCreate({
      title: title.trim(),
      ...(upForGrabs ? { upForGrabs: true } : { personIds }),
      starsValue: stars,
      // rrule convention: 0 = Monday … 6 = Sunday; luxon weekday is 1–7
      recurrence:
        repeat === 'once'
          ? null
          : repeat === 'daily'
            ? { freq: 'daily' }
            : { freq: 'weekly', byWeekdays: [today.weekday - 1] },
      anchorDate: today.toISODate()!,
      routine: null
    })
  }

  return (
    <Card>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <TextInput value={title} onChange={setTitle} placeholder="Chore (e.g. Feed the dog)" autoFocus />
        {people.length === 0 && (
          <p className="text-sm font-semibold text-ink-faint">Add a family member before creating a chore.</p>
        )}
        <div>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={!upForGrabs}
              onClick={() => {
                setUpForGrabs(false)
                if (personIds.length === 0 && people[0]) setPersonIds([people[0].id])
              }}
              className={`pressable min-h-11 flex-1 rounded-xl px-3 text-sm font-extrabold ${!upForGrabs ? 'bg-accent text-white' : 'bg-paper-deep text-ink-soft'}`}
            >
              Assigned
            </button>
            <button
              type="button"
              aria-pressed={upForGrabs}
              onClick={() => {
                setUpForGrabs(true)
                setPersonIds([])
              }}
              className={`pressable min-h-11 flex-1 rounded-xl px-3 text-sm font-extrabold ${upForGrabs ? 'bg-accent text-white' : 'bg-paper-deep text-ink-soft'}`}
            >
              Up for Grabs
            </button>
          </div>
        </div>
        {upForGrabs ? (
          <p className="text-sm font-semibold text-ink-soft">Anyone in the family can claim it and earn its stars.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {people.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={personIds.includes(p.id)}
                onClick={() => setPersonIds(personIds.includes(p.id) ? personIds.filter((personId) => personId !== p.id) : [...personIds, p.id])}
                className={`pressable flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-sm font-extrabold ${
                  personIds.includes(p.id) ? 'bg-accent text-white' : 'bg-paper-deep text-ink-soft'
                }`}
              >
                <PersonAvatar name={p.name} color={p.color} avatar={p.avatar} size="sm" />
                {p.name}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3">
          <div className="flex overflow-hidden rounded-xl bg-paper-deep">
            {(['once', 'daily', 'weekly'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRepeat(r)}
                className={`min-h-11 px-3 text-sm font-extrabold ${repeat === r ? 'bg-card shadow-card' : 'text-ink-soft'}`}
              >
                {r === 'once' ? 'Just today' : r === 'daily' ? 'Every day' : `${today.toFormat('cccc')}s`}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fewer stars"
              onClick={() => setStars((s) => Math.max(0, s - 1))}
              className="pressable h-11 w-11 rounded-xl bg-paper-deep text-lg font-extrabold"
            >
              −
            </button>
            <span className="min-w-10 text-center text-base font-extrabold">★ {stars}</span>
            <button
              type="button"
              aria-label="More stars"
              onClick={() => setStars((s) => Math.min(99, s + 1))}
              className="pressable h-11 w-11 rounded-xl bg-paper-deep text-lg font-extrabold"
            >
              +
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          <PrimaryButton type="submit" disabled={!people.length || !title.trim() || (!upForGrabs && !personIds.length)}>
            Add chore
          </PrimaryButton>
          <GhostButton onClick={onCancel}>Cancel</GhostButton>
        </div>
      </form>
    </Card>
  )
}

function ManageChores({ people }: { people: PersonDto[] }) {
  const { data: chores = [] } = useChores()
  if (chores.length === 0) return <EmptyNote>No chores defined yet.</EmptyNote>
  return (
    <div className="flex flex-col gap-3">
      {chores.map((chore) => (
        <ManageChoreRow key={chore.id} chore={chore} person={chore.personId ? people.find((p) => p.id === chore.personId) : undefined} />
      ))}
    </div>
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
  if (!chore) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-card p-5 shadow-float">
        <h2 className="mb-1 font-display text-2xl font-semibold">Who completed it?</h2>
        <p className="mb-4 truncate text-sm font-semibold text-ink-soft">
          {chore.title} · ★ {chore.starsValue}
        </p>
        {people.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-ink-soft">Add a family member before claiming this chore.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {people.map((person) => (
              <button
                key={person.id}
                type="button"
                disabled={mutations.complete.isPending}
                onClick={() => mutations.complete.mutate(
                  { choreId: chore.choreId, date, personId: person.id },
                  { onSuccess: onClose }
                )}
                className="pressable flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-line bg-paper-deep/40 p-3 text-center disabled:opacity-40"
              >
                <PersonAvatar name={person.name} color={person.color} avatar={person.avatar} size="lg" />
                <span className="text-base font-extrabold">{person.name}</span>
              </button>
            ))}
          </div>
        )}
        {mutations.complete.isError && (
          <p role="status" className="mt-3 text-sm font-bold text-ember-deep">
            {mutations.complete.error.message}
          </p>
        )}
        <div className="mt-4 flex justify-end">
          <GhostButton onClick={onClose}>Cancel</GhostButton>
        </div>
      </div>
    </div>
  )
}

function ManageChoreRow({ chore, person }: { chore: ChoreDto; person: PersonDto | undefined }) {
  const mutations = useChoreMutations()
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(chore.title)

  return (
    <Card className={chore.active ? '' : 'opacity-60'}>
      <div className="flex items-center gap-2.5">
        {person && <PersonAvatar name={person.name} color={person.color} avatar={person.avatar} size="sm" />}
        {editing ? (
          <form
            className="flex min-w-0 flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (title.trim()) mutations.update.mutate({ id: chore.id, title: title.trim() })
              setEditing(false)
            }}
          >
            <TextInput value={title} onChange={setTitle} autoFocus />
            <PrimaryButton type="submit">Save</PrimaryButton>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="pressable min-w-0 flex-1 truncate py-1 text-left text-base font-bold"
          >
            {chore.title}
            <span className="ml-2 text-sm font-extrabold text-ink-faint">
              {chore.upForGrabs ? '· Up for Grabs · ' : '· '}★ {chore.starsValue}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => mutations.update.mutate({ id: chore.id, active: !chore.active })}
          className="pressable shrink-0 rounded-lg bg-paper-deep px-2.5 py-1.5 text-sm font-extrabold text-ink-soft"
        >
          {chore.active ? 'Pause' : 'Resume'}
        </button>
      </div>
    </Card>
  )
}
