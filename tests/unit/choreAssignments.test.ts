import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type DbHandle } from '../../src/main/db/client'
import { runMigrations } from '../../src/main/db/migrations'
import { createChoresService, type ChoresService } from '../../src/main/services/choresService'
import { choreCreateSchema } from '../../src/shared/ipc/schemas'

describe('multi-person chores and starting stars', () => {
  let handle: DbHandle
  let chores: ChoresService
  beforeEach(() => {
    handle = openDatabase(':memory:')
    handle.sqlite.exec(`
      INSERT INTO people (id,name,color,role,created_at) VALUES
      ('ojas','Ojas','#46A758','child','2026-01-01T00:00:00Z'),
      ('uma','Uma','#2563eb','child','2026-01-01T00:00:00Z');
    `)
    chores = createChoresService(handle.db, () => 'UTC')
  })
  afterEach(() => handle.sqlite.close())

  it('keeps one chore while awarding and reversing stars independently per assignee', () => {
    const chore = chores.create({
      title: 'Empty dishwasher', personIds: ['ojas', 'uma'], starsValue: 5,
      recurrence: { freq: 'daily' }, anchorDate: '2026-01-01'
    })
    expect(chore.personIds).toEqual(['ojas', 'uma'])
    expect(chores.list()).toHaveLength(1)
    expect(chores.getDay('2026-12-13')).toHaveLength(2)
    chores.setBalance('ojas', 123)
    chores.setBalance('uma', 178)
    expect(chores.complete(chore.id, '2026-12-13', 'ojas').balance).toBe(128)
    expect(chores.complete(chore.id, '2026-12-13', 'ojas').balance).toBe(128)
    expect(chores.balanceOf('uma')).toBe(178)
    expect(chores.getDay('2026-12-13').find((entry) => entry.personId === 'uma')?.completed).toBe(false)
    expect(chores.complete(chore.id, '2026-12-13', 'uma').balance).toBe(183)
    expect(chores.uncomplete(chore.id, '2026-12-13', 'ojas').balance).toBe(123)
    expect(chores.balanceOf('uma')).toBe(183)
    expect(() => chores.complete(chore.id, '2026-12-13')).toThrow(/person|assignee/i)
    expect(() => chores.complete(chore.id, '2026-12-13', 'unknown')).toThrow()
  })

  it('updates assignees without duplicating chores or losing completion history', () => {
    const chore = chores.create({ title: 'Dishes', personId: 'ojas', starsValue: 5 })
    chores.complete(chore.id, '2026-12-13')
    chores.update({ id: chore.id, personIds: ['ojas', 'uma'] })
    expect(chores.list()).toHaveLength(1)
    expect(chores.list()[0].personIds).toEqual(['ojas', 'uma'])
    expect(chores.balanceOf('ojas')).toBe(5)
    chores.complete(chore.id, '2026-12-13', 'uma')
    expect(chores.balanceOf('uma')).toBe(5)
    chores.update({ id: chore.id, personIds: ['uma'] })
    expect(chores.list()[0].personIds).toEqual(['uma'])
    expect(chores.balanceOf('ojas')).toBe(5)
    expect(() => chores.update({ id: chore.id, personIds: [] })).toThrow()
    expect(chores.list()[0].personIds).toEqual(['uma'])
  })

  it('does not reverse the wrong person after a legacy single-assignee chore is reassigned', () => {
    const chore = chores.create({ title: 'Dishes', personId: 'ojas', starsValue: 5 })
    chores.complete(chore.id, '2026-12-13')
    chores.update({ id: chore.id, personId: 'uma' })
    chores.uncomplete(chore.id, '2026-12-13', 'ojas')
    expect(chores.balanceOf('ojas')).toBe(0)
    expect(chores.balanceOf('uma')).toBe(0)
  })

  it('rejects empty, duplicated, nonexistent, or contradictory assignments atomically', () => {
    for (const input of [{ personIds: [] }, { personIds: ['ojas', 'ojas'] }, { personIds: ['ojas', 'missing'] }, { personId: 'ojas', personIds: ['uma'] }]) {
      expect(() => chores.create({ title: 'Dishes', starsValue: 5, ...input })).toThrow()
    }
    expect(chores.list()).toEqual([])
    expect(choreCreateSchema.safeParse({ title: 'Dishes', starsValue: 5, personIds: [] }).success).toBe(false)
  })

  it('adjusts balances through the ledger, is idempotent, and preserves earned stars', () => {
    const chore = chores.create({ title: 'Dishes', personId: 'ojas', starsValue: 5 })
    chores.complete(chore.id, '2026-12-13')
    chores.setBalance('ojas', 123)
    chores.setBalance('ojas', 123)
    const rows = handle.sqlite.prepare('SELECT * FROM star_ledger').all()
    expect(rows).toHaveLength(2)
    expect(chores.balanceOf('ojas')).toBe(123)
    chores.uncomplete(chore.id, '2026-12-13')
    expect(chores.balanceOf('ojas')).toBe(118)
    for (const balance of [-1, 1.5, Infinity, 1000001]) expect(() => chores.setBalance('ojas', balance)).toThrow()
    expect(() => chores.setBalance('unknown', 10)).toThrow()
  })

  it('migrates existing assignments, completions, and ledger IDs without resetting balances', () => {
    const chore = chores.create({ title: 'Dishes', personId: 'ojas', starsValue: 5 })
    chores.complete(chore.id, '2026-12-13')
    const ledgerBefore = handle.sqlite.prepare('SELECT * FROM star_ledger').all()
    const completedBefore = handle.sqlite.prepare('SELECT * FROM chore_completions').all()
    handle.sqlite.exec(`
      DROP TABLE chore_assignees;
      ALTER TABLE people DROP COLUMN avatar;
      CREATE UNIQUE INDEX legacy_completion_once ON chore_completions(chore_id,due_date);
      PRAGMA user_version = 1;
    `)
    runMigrations(handle.sqlite)
    expect(chores.list()[0].personIds).toEqual(['ojas'])
    expect(handle.sqlite.prepare('SELECT * FROM star_ledger').all()).toEqual(ledgerBefore)
    expect(handle.sqlite.prepare('SELECT * FROM chore_completions').all()).toEqual(completedBefore)
    chores.update({ id: chore.id, personIds: ['ojas', 'uma'] })
    chores.complete(chore.id, '2026-12-13', 'uma')
    expect(chores.balanceOf('ojas')).toBe(5)
    expect(chores.balanceOf('uma')).toBe(5)
  })
})
