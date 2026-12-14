import { z } from 'zod'

export const AVATAR_CHARACTERS = ['person', 'cat', 'dog', 'bunny', 'fox', 'bear', 'panda', 'frog', 'unicorn', 'robot'] as const
export const AVATAR_HAIR = ['short', 'bob', 'curls', 'mohawk', 'buns', 'none'] as const
export const AVATAR_OUTFITS = ['tee', 'hoodie', 'overalls', 'dress'] as const
export const AVATAR_HATS = ['none', 'santa', 'elf', 'pumpkin', 'witch', 'party', 'crown', 'beanie', 'flowers'] as const
export const AVATAR_GLASSES = ['none', 'round', 'sunglasses', 'hearts'] as const
export const AVATAR_DECORATIONS = ['none', 'stars', 'hearts', 'freckles'] as const
export const AVATAR_EXPRESSIONS = ['smile', 'grin', 'wink'] as const

const color = z.string().regex(/^#[0-9a-f]{6}$/i)
export const avatarSchema = z.object({
  character: z.enum(AVATAR_CHARACTERS),
  bodyColor: color,
  hair: z.enum(AVATAR_HAIR),
  hairColor: color,
  outfit: z.enum(AVATAR_OUTFITS),
  outfitColor: color,
  hat: z.enum(AVATAR_HATS),
  glasses: z.enum(AVATAR_GLASSES),
  decoration: z.enum(AVATAR_DECORATIONS),
  expression: z.enum(AVATAR_EXPRESSIONS)
}).strict()

export type AvatarConfig = z.infer<typeof avatarSchema>

export const DEFAULT_AVATAR: AvatarConfig = {
  character: 'person',
  bodyColor: '#f5c9a5',
  hair: 'curls',
  hairColor: '#6d3f2b',
  outfit: 'hoodie',
  outfitColor: '#818cf8',
  hat: 'none',
  glasses: 'none',
  decoration: 'none',
  expression: 'smile'
}

export const AVATAR_COLORS = [
  { label: 'Peach', value: '#f5c9a5' },
  { label: 'Caramel', value: '#c88b58' },
  { label: 'Cocoa', value: '#754d3a' },
  { label: 'Rose', value: '#fb9bb4' },
  { label: 'Lavender', value: '#b8a3ef' },
  { label: 'Mint', value: '#80d6b0' },
  { label: 'Sky', value: '#80c9ef' },
  { label: 'Sunshine', value: '#f8cf61' },
  { label: 'Snow', value: '#f5f1e8' },
  { label: 'Midnight', value: '#343044' },
  { label: 'Tangerine', value: '#f49b55' },
  { label: 'Berry', value: '#bb5a9b' }
] as const

export function parseStoredAvatar(raw: string | null | undefined): AvatarConfig | null {
  if (!raw) return null
  try {
    const parsed = avatarSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
