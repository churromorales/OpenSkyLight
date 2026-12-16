export const TIMER_SOUNDS = [
  { id: 'gentle', name: 'Gentle rings', description: 'A soft, friendly ding', icon: '🔔', category: 'classic', durationMs: 1200 },
  { id: 'chimes', name: 'Wind chimes', description: 'A little moment of zen', icon: '🎐', category: 'classic', durationMs: 1800 },
  { id: 'bell', name: 'Kitchen bell', description: 'Dinner is officially ready', icon: '🛎️', category: 'classic', durationMs: 1300 },
  { id: 'arcade', name: 'Arcade', description: 'You just beat the clock', icon: '👾', category: 'classic', durationMs: 1100 },
  { id: 'fart', name: 'Fart', description: 'A very important announcement', icon: '💨', category: 'funny', durationMs: 1440 },
  { id: 'dog', name: 'Dog bark', description: 'Your good boy timekeeper', icon: '🐶', category: 'funny', durationMs: 2400 },
  { id: 'cat', name: 'Cat meow', description: 'The cat would like a word', icon: '🐱', category: 'funny', durationMs: 780 },
  { id: 'duck', name: 'Duck quack', description: 'Quack. Quack. Time’s up.', icon: '🦆', category: 'funny', durationMs: 3470 }
] as const

export type TimerSoundId = (typeof TIMER_SOUNDS)[number]['id']

export function isTimerSoundId(value: unknown): value is TimerSoundId {
  return TIMER_SOUNDS.some((sound) => sound.id === value)
}

export const TIMER_SOUND_CREDITS = [
  { name: 'Fart', artist: 'El Charpi', source: 'https://commons.wikimedia.org/wiki/File:Fart.ogg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { name: 'Cat meow', artist: 'Dan Crosby', source: 'https://commons.wikimedia.org/wiki/File:Meow.ogg', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  { name: 'Dog bark', artist: 'Dr. Nono YesMaybe', source: 'https://commons.wikimedia.org/wiki/File:Dog_barking.webm', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { name: 'Duck quack', artist: 'Jonathon Jongsma', source: 'https://commons.wikimedia.org/wiki/File:Anas_platyrhynchos_-_Mallard_-_XC62258.ogg', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' }
] as const
