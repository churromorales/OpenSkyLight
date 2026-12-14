import { afterEach, describe, expect, it } from 'vitest'
import { avatarSchema, DEFAULT_AVATAR, parseStoredAvatar } from '../../src/shared/avatar'
import { avatarDataUrl } from '../../src/shared/avatarSvg'
import { openDatabase, type DbHandle } from '../../src/main/db/client'
import { createPeopleService } from '../../src/main/services/peopleService'
import { personUpdateSchema } from '../../src/shared/ipc/schemas'

describe('playful avatar validation', () => {
  it('accepts colorful animals with independent holiday hats and sunglasses', () => {
    const avatar = { ...DEFAULT_AVATAR, character: 'cat', bodyColor: '#a78bfa', hat: 'santa', glasses: 'sunglasses' }
    expect(avatarSchema.parse(avatar)).toEqual(avatar)
  })

  it('rejects unknown characters, injected SVG/colors, and unsupported accessories', () => {
    for (const patch of [
      { character: 'external-image' }, { bodyColor: '<svg onload=evil>' },
      { hairColor: 'url(https://evil)' }, { hat: 'unknown' }, { glasses: 'unknown' }
    ]) expect(avatarSchema.safeParse({ ...DEFAULT_AVATAR, ...patch }).success).toBe(false)
    expect(personUpdateSchema.safeParse({ id: 'person', avatar: { ...DEFAULT_AVATAR, hat: 'unknown' } }).success).toBe(false)
  })

  it('falls back safely for missing or corrupt stored avatars', () => {
    expect(parseStoredAvatar(null)).toBeNull()
    expect(parseStoredAvatar('broken')).toBeNull()
    expect(parseStoredAvatar('{"character":"unknown"}')).toBeNull()
    expect(parseStoredAvatar(JSON.stringify(DEFAULT_AVATAR))).toEqual(DEFAULT_AVATAR)
  })

  it('produces local SVG artwork with the selected character and accessories', () => {
    const normal = avatarDataUrl(DEFAULT_AVATAR, '#46a758')
    const festive = avatarDataUrl({ ...DEFAULT_AVATAR, character: 'bunny', hat: 'santa', glasses: 'sunglasses' }, '#46a758')
    expect(normal).toMatch(/^data:image\/svg\+xml/)
    expect(festive).not.toBe(normal)
    expect(decodeURIComponent(festive!)).toContain('data-hat="santa"')
    expect(decodeURIComponent(festive!)).toContain('data-glasses="sunglasses"')
    expect(decodeURIComponent(festive!)).not.toMatch(/<script|https?:\/\/(?!www.w3.org)/)
  })

  it('keeps facial features visible when a dark character color is selected', () => {
    const svg = decodeURIComponent(avatarDataUrl({ ...DEFAULT_AVATAR, bodyColor: '#343044' }, '#80c9ef')!)
    expect(svg).toContain('r="3.4" fill="#fff8ed"')
  })
})

describe('profile avatar storage', () => {
  let handle: DbHandle | undefined
  afterEach(() => handle?.sqlite.close())

  it('creates, edits, reloads, and removes an avatar while preserving profile properties', () => {
    handle = openDatabase(':memory:')
    const service = createPeopleService(handle.db)
    const person = service.create({ name: 'Ojas', color: '#46a758', role: 'child', avatar: DEFAULT_AVATAR })
    expect(person.avatar).toEqual(DEFAULT_AVATAR)
    const festive = { ...DEFAULT_AVATAR, hat: 'santa' as const }
    service.update({ id: person.id, avatar: festive })
    expect(createPeopleService(handle.db).list()[0].avatar).toEqual(festive)
    const cleared = service.update({ id: person.id, avatar: null })
    expect(cleared.avatar).toBeNull()
    expect(cleared.name).toBe('Ojas')
    expect(cleared.color).toBe('#46a758')
    expect(cleared.role).toBe('child')
  })

  it('keeps older profiles valid and preserves the avatar when editing other fields', () => {
    handle = openDatabase(':memory:')
    const service = createPeopleService(handle.db)
    const legacy = service.create({ name: 'Uma', color: '#2563eb', role: 'child' })
    expect(legacy.avatar).toBeNull()
    service.update({ id: legacy.id, avatar: DEFAULT_AVATAR })
    expect(service.update({ id: legacy.id, name: 'Uma!' }).avatar).toEqual(DEFAULT_AVATAR)
    handle.sqlite.prepare('UPDATE people SET avatar = ? WHERE id = ?').run('corrupt', legacy.id)
    expect(service.list()[0].avatar).toBeNull()
  })
})
