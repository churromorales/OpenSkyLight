import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { openDatabase, type DbHandle } from '../../src/main/db/client'

describe('one-time existing-star import', () => {
  let directory: string
  let handle: DbHandle
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'osl-star-import-test-'))
    handle = openDatabase(join(directory, 'openskylight.db'))
    handle.sqlite.exec(`
      INSERT INTO people (id,name,color,role,created_at) VALUES
      ('ojas','Ojas','#46A758','child','2026-01-01T00:00:00Z'),
      ('uma','Uma','#2563eb','child','2026-01-01T00:00:00Z');
      INSERT INTO star_ledger (id,person_id,delta,reason,created_at)
      VALUES ('existing','ojas',5,'chore','2026-12-13T00:00:00Z');
    `)
  })
  afterEach(() => {
    handle.sqlite.close()
    rmSync(directory, { recursive: true, force: true })
  })

  function run(...extra: string[]) {
    return spawnSync(process.execPath, [
      'scripts/set-star-balances.mjs', '--database', join(directory, 'openskylight.db'),
      '--balance', 'Ojas=123', '--balance', 'Uma=178', ...extra
    ], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' })
  }

  it('previews without writing, backs up before importing, and does not double-credit on rerun', () => {
    const preview = run('--dry-run')
    expect(preview.status, preview.stderr).toBe(0)
    expect(handle.sqlite.prepare('SELECT * FROM star_ledger').all()).toHaveLength(1)
    expect(readdirSync(directory).some((file) => file.endsWith('.bak'))).toBe(false)
    const applied = run()
    expect(applied.status, applied.stderr).toBe(0)
    expect(handle.sqlite.prepare("SELECT SUM(delta) AS balance FROM star_ledger WHERE person_id='ojas'").get()).toEqual({ balance: 123 })
    expect(handle.sqlite.prepare("SELECT SUM(delta) AS balance FROM star_ledger WHERE person_id='uma'").get()).toEqual({ balance: 178 })
    expect(handle.sqlite.prepare("SELECT delta FROM star_ledger WHERE id='existing'").get()).toEqual({ delta: 5 })
    expect(readdirSync(directory).filter((file) => file.endsWith('.bak'))).toHaveLength(1)
    expect(run().status).toBe(0)
    expect(handle.sqlite.prepare('SELECT * FROM star_ledger').all()).toHaveLength(3)
  })

  it('rejects ambiguous names before writing or making a backup', () => {
    handle.sqlite.exec("INSERT INTO people (id,name,color,role,created_at) VALUES ('another','Ojas','#46A758','child','2026-01-01T00:00:00Z')")
    expect(run().status).not.toBe(0)
    expect(handle.sqlite.prepare('SELECT * FROM star_ledger').all()).toHaveLength(1)
    expect(readdirSync(directory).some((file) => file.endsWith('.bak'))).toBe(false)
  })
})
