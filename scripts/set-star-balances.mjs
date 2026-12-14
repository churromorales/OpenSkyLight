import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'

const require = createRequire(import.meta.url)
const Database = require('better-sqlite3')
const args = process.argv.slice(2)
const databaseIndex = args.indexOf('--database')
const dryRun = args.includes('--dry-run')
if (databaseIndex < 0 || !args[databaseIndex + 1]) throw new Error('Provide --database /path/to/openskylight.db')
const databasePath = resolve(args[databaseIndex + 1])
const targets = []
for (let index = 0; index < args.length; index++) {
  if (args[index] !== '--balance') continue
  const match = /^(.+)=(\d+)$/.exec(args[++index] ?? '')
  if (!match || !Number.isSafeInteger(Number(match[2])) || Number(match[2]) > 1_000_000) {
    throw new Error('Use --balance Name=123 with a whole number between 0 and 1000000')
  }
  targets.push({ name: match[1].trim(), balance: Number(match[2]) })
}
if (!targets.length) throw new Error('Provide at least one --balance Name=123')
const database = new Database(databasePath, { readonly: dryRun, fileMustExist: true })
database.pragma('foreign_keys = ON')
database.pragma('busy_timeout = 5000')
try {
  const seen = new Set()
  const people = targets.map((target) => {
    const matches = database.prepare(
      'SELECT id,name FROM people WHERE lower(trim(name)) = lower(?) AND deleted_at IS NULL'
    ).all(target.name)
    if (matches.length !== 1) throw new Error(`Expected exactly one active profile named ${target.name}; found ${matches.length}`)
    const person = matches[0]
    if (seen.has(person.id)) throw new Error(`Profile ${person.name} was supplied more than once`)
    seen.add(person.id)
    return { ...person, target: target.balance }
  })
  const balanceOf = (personId) => database.prepare(
    'SELECT COALESCE(SUM(delta),0) AS balance FROM star_ledger WHERE person_id = ?'
  ).get(personId).balance
  const preview = people.map((person) => ({ ...person, current: balanceOf(person.id) }))
  console.log(JSON.stringify({ dryRun, changes: preview }, null, 2))
  if (!dryRun && preview.some((person) => person.current !== person.target)) {
    const backupPath = `${databasePath}.before-star-import-${Date.now()}.bak`
    await database.backup(backupPath)
    console.log(`Backup: ${backupPath}`)
    database.transaction(() => {
      const insert = database.prepare(
        'INSERT INTO star_ledger (id,person_id,delta,reason,ref_id,created_at) VALUES (?,?,?,?,?,?)'
      )
      for (const person of people) {
        const delta = person.target - balanceOf(person.id)
        if (delta !== 0) insert.run(randomUUID(), person.id, delta, 'manual_adjust', 'import-existing-stars', new Date().toISOString())
      }
    }).immediate()
  }
  console.log(JSON.stringify({ balances: people.map((person) => ({ name: person.name, balance: balanceOf(person.id) })) }, null, 2))
} finally {
  database.close()
}
