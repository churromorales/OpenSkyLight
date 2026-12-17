import type DatabaseType from 'better-sqlite3'
import { PERSON_COLORS } from '@shared/types'

/**
 * Hand-rolled migrations driven by PRAGMA user_version so the SQL ships inside the
 * bundled main process (no migration folder to package). Append new entries only —
 * never edit an existing one once released.
 */
type Migration = string | ((sqlite: DatabaseType.Database) => void)

const MIGRATIONS: Migration[] = [
  // 001 — initial schema
  `
  CREATE TABLE people (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'child',
    avatar_path TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    deleted_at TEXT
  );

  CREATE TABLE google_accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    refresh_token_enc BLOB,
    scopes TEXT,
    connected_at TEXT,
    last_refresh_error TEXT
  );

  CREATE TABLE calendars (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL DEFAULT 'local',
    google_account_id TEXT REFERENCES google_accounts(id),
    google_calendar_id TEXT,
    ics_url TEXT,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#0091FF',
    read_only INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1,
    sync_token TEXT,
    ics_etag TEXT,
    ics_last_modified TEXT,
    last_synced_at TEXT,
    sync_error TEXT,
    deleted_at TEXT
  );

  CREATE TABLE events (
    id TEXT PRIMARY KEY,
    calendar_id TEXT NOT NULL REFERENCES calendars(id),
    provider_event_id TEXT,
    etag TEXT,
    ical_uid TEXT,
    title TEXT NOT NULL DEFAULT '',
    description TEXT,
    location TEXT,
    start_at TEXT NOT NULL,
    end_at TEXT NOT NULL,
    tz TEXT NOT NULL,
    all_day INTEGER NOT NULL DEFAULT 0,
    rrule TEXT,
    rdates TEXT,
    exdates TEXT,
    recurring_event_id TEXT,
    original_start_at TEXT,
    status TEXT NOT NULL DEFAULT 'confirmed',
    dirty INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    remote_updated_at TEXT
  );
  CREATE INDEX idx_events_calendar_start ON events(calendar_id, start_at);
  CREATE INDEX idx_events_provider ON events(provider_event_id);
  CREATE INDEX idx_events_master ON events(recurring_event_id);

  CREATE TABLE event_people (
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    PRIMARY KEY (event_id, person_id)
  );

  CREATE TABLE sync_outbox (
    id TEXT PRIMARY KEY,
    entity TEXT NOT NULL DEFAULT 'event',
    entity_id TEXT NOT NULL,
    op TEXT NOT NULL,
    payload TEXT NOT NULL,
    base_etag TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    next_attempt_at TEXT,
    last_error TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE chores (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    icon TEXT,
    person_id TEXT REFERENCES people(id),
    stars_value INTEGER NOT NULL DEFAULT 1,
    schedule_rrule TEXT,
    due_date TEXT,
    routine TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    deleted_at TEXT
  );

  CREATE TABLE chore_completions (
    id TEXT PRIMARY KEY,
    chore_id TEXT NOT NULL REFERENCES chores(id),
    person_id TEXT NOT NULL REFERENCES people(id),
    due_date TEXT NOT NULL,
    completed_at TEXT NOT NULL,
    stars_awarded INTEGER NOT NULL DEFAULT 0,
    UNIQUE (chore_id, due_date)
  );
  CREATE INDEX idx_completions_chore_date ON chore_completions(chore_id, due_date);

  CREATE TABLE star_ledger (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL REFERENCES people(id),
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    ref_id TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE rewards (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    icon TEXT,
    cost_stars INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT
  );

  CREATE TABLE reward_redemptions (
    id TEXT PRIMARY KEY,
    reward_id TEXT NOT NULL REFERENCES rewards(id),
    person_id TEXT NOT NULL REFERENCES people(id),
    stars_spent INTEGER NOT NULL,
    redeemed_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
  );

  CREATE TABLE lists (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#0091FF',
    kind TEXT NOT NULL DEFAULT 'custom',
    sort_order INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT
  );

  CREATE TABLE list_items (
    id TEXT PRIMARY KEY,
    list_id TEXT NOT NULL REFERENCES lists(id),
    text TEXT NOT NULL,
    checked INTEGER NOT NULL DEFAULT 0,
    checked_at TEXT,
    person_id TEXT REFERENCES people(id),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE recipes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    ingredients TEXT,
    instructions TEXT,
    image_path TEXT,
    tags TEXT,
    created_at TEXT NOT NULL,
    deleted_at TEXT
  );

  CREATE TABLE meal_slots (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    slot TEXT NOT NULL,
    recipe_id TEXT REFERENCES recipes(id),
    free_text TEXT,
    UNIQUE (date, slot)
  );
  CREATE INDEX idx_meal_slots_date ON meal_slots(date);

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
  `
  CREATE TABLE chore_assignees (
    chore_id TEXT NOT NULL REFERENCES chores(id),
    person_id TEXT NOT NULL REFERENCES people(id),
    PRIMARY KEY (chore_id, person_id)
  );
  INSERT INTO chore_assignees (chore_id, person_id)
    SELECT id, person_id FROM chores WHERE person_id IS NOT NULL;

  CREATE TABLE chore_completions_multi (
    id TEXT PRIMARY KEY,
    chore_id TEXT NOT NULL REFERENCES chores(id),
    person_id TEXT NOT NULL REFERENCES people(id),
    due_date TEXT NOT NULL,
    completed_at TEXT NOT NULL,
    stars_awarded INTEGER NOT NULL DEFAULT 0,
    UNIQUE (chore_id, person_id, due_date)
  );
  INSERT INTO chore_completions_multi
    SELECT id, chore_id, person_id, due_date, completed_at, stars_awarded FROM chore_completions;
  DROP TABLE chore_completions;
  ALTER TABLE chore_completions_multi RENAME TO chore_completions;
  CREATE INDEX idx_completions_chore_date ON chore_completions(chore_id, due_date);
  `,
  `ALTER TABLE people ADD COLUMN avatar TEXT;`,
  // 004 — move saved family/default colors to the muted calendar palette.
  (sqlite) => {
    const previous = [
      '#E5484D', '#F76B15', '#FFB224', '#46A758', '#12A594',
      '#0091FF', '#6E56CF', '#D6409F', '#8E4EC6', '#00749E'
    ]
    const palette = PERSON_COLORS.map((color) => ({
      color,
      rgb: [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16))
    }))
    const nearest = (color: string): string => {
      const normalized = color.toUpperCase()
      if (!/^#[0-9A-F]{6}$/.test(normalized)) return PERSON_COLORS[0]
      const rgb = [1, 3, 5].map((offset) => Number.parseInt(normalized.slice(offset, offset + 2), 16))
      return palette.reduce((best, option) => {
        const distance = rgb.reduce((sum, channel, index) => sum + (channel - option.rgb[index]) ** 2, 0)
        return distance < best.distance ? { color: option.color, distance } : best
      }, { color: palette[0].color, distance: Infinity }).color
    }
    const updatePerson = sqlite.prepare('UPDATE people SET color = ? WHERE id = ?')
    const people = sqlite.prepare('SELECT id, color FROM people ORDER BY sort_order, created_at, id').all() as { id: string; color: string }[]
    for (const person of people) updatePerson.run(nearest(person.color), person.id)

    for (const [index, oldColor] of previous.entries()) {
      const newColor = PERSON_COLORS[index]
      for (const table of ['calendars', 'lists']) {
        // Table identifiers are selected from this fixed internal allowlist.
        sqlite.prepare(`UPDATE ${table} SET color = ? WHERE color = ?${table === 'calendars' ? " AND provider = 'local'" : ''}`)
          .run(newColor, oldColor)
      }
    }
  },
  `ALTER TABLE chores ADD COLUMN up_for_grabs INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE chore_completions ADD COLUMN shared_claim INTEGER NOT NULL DEFAULT 0;
   CREATE UNIQUE INDEX idx_shared_chore_claim_once
     ON chore_completions(chore_id, due_date) WHERE shared_claim = 1;`,
  `ALTER TABLE chores ADD COLUMN description TEXT;
   ALTER TABLE chores ADD COLUMN deadline_date TEXT;`
]

export function runMigrations(sqlite: DatabaseType.Database): void {
  const current = sqlite.pragma('user_version', { simple: true }) as number
  for (let v = current; v < MIGRATIONS.length; v++) {
    sqlite.transaction(() => {
      const migration = MIGRATIONS[v]
      if (typeof migration === 'string') sqlite.exec(migration)
      else migration(sqlite)
      sqlite.pragma(`user_version = ${v + 1}`)
    })()
  }
}
