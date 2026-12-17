import type { NewsItemDto } from './rss'

export interface DailyJoke {
  setup: string
  punchline: string
}

export interface DailyWord {
  word: string
  definition: string
}

export interface DailyBriefDto {
  date: string
  news: NewsItemDto | null
  joke: DailyJoke
  word: DailyWord
  premierLeague: NewsItemDto | null
}

const JOKES: DailyJoke[] = [
  { setup: 'Why did the bicycle fall over?', punchline: 'It was two-tired.' },
  { setup: 'What do you call a bear with no teeth?', punchline: 'A gummy bear.' },
  { setup: 'What did one wall say to the other?', punchline: 'I’ll meet you at the corner.' },
  { setup: 'What do you call a sleeping dinosaur?', punchline: 'A dino-snore.' },
  { setup: 'What kind of tree fits in your hand?', punchline: 'A palm tree.' },
  { setup: 'What do clouds wear under their clothes?', punchline: 'Thunderwear.' },
  { setup: 'What did the zero say to the eight?', punchline: 'Nice belt!' },
  { setup: 'How does a penguin build a house?', punchline: 'Igloos it together.' },
  { setup: 'Why did the tomato turn red?', punchline: 'It saw the salad dressing.' },
  { setup: 'What do you call an alligator in a vest?', punchline: 'An investigator.' },
  { setup: 'What kind of room has no doors or windows?', punchline: 'A mushroom.' },
  { setup: 'Why did the math book look sad?', punchline: 'It had too many problems.' },
  { setup: 'Where do cows go on Friday night?', punchline: 'The moo-vies.' },
  { setup: 'What do you call a boomerang that will not come back?', punchline: 'A stick.' },
  { setup: 'What has ears but cannot hear?', punchline: 'A cornfield.' },
  { setup: 'What do you call a happy cowboy?', punchline: 'A jolly rancher.' },
  { setup: 'What did the ocean say to the beach?', punchline: 'Nothing. It just waved.' },
  { setup: 'Why was the broom late?', punchline: 'It swept in.' },
  { setup: 'What did the big flower say to the little flower?', punchline: 'Hi, bud!' },
  { setup: 'How do you make a lemon drop?', punchline: 'You let it fall.' },
  { setup: 'Why are frogs so happy?', punchline: 'They eat whatever bugs them.' },
  { setup: 'What do you call a cow with no legs?', punchline: 'Ground beef.' },
  { setup: 'Why did the student eat their homework?', punchline: 'The teacher said it was a piece of cake.' },
  { setup: 'What did the left eye say to the right eye?', punchline: 'Between us, something smells.' },
  { setup: 'Why did the cookie visit the doctor?', punchline: 'It was feeling crumbly.' },
  { setup: 'What do you call a snowman in summer?', punchline: 'A puddle.' },
  { setup: 'Why did the music teacher need a ladder?', punchline: 'To reach the high notes.' },
  { setup: 'What do you get when you cross a sheep and a kangaroo?', punchline: 'A woolly jumper.' },
  { setup: 'Why did the picture go to jail?', punchline: 'It was framed.' },
  { setup: 'What do you call a pile of cats?', punchline: 'A meow-tain.' }
]

const WORDS: DailyWord[] = [
  { word: 'curious', definition: 'Eager to learn or discover something.' },
  { word: 'luminous', definition: 'Giving off light or seeming to glow.' },
  { word: 'resilient', definition: 'Able to recover after a challenge.' },
  { word: 'serendipity', definition: 'Finding something lovely by happy chance.' },
  { word: 'gravity', definition: 'The force that pulls objects toward one another.' },
  { word: 'meticulous', definition: 'Very careful about small details.' },
  { word: 'tranquil', definition: 'Calm and peaceful.' },
  { word: 'ecosystem', definition: 'Living things and their environment working together.' },
  { word: 'magnificent', definition: 'Very beautiful, impressive, or grand.' },
  { word: 'adapt', definition: 'To change in a helpful way for a new situation.' },
  { word: 'benevolent', definition: 'Kind and eager to do good.' },
  { word: 'intricate', definition: 'Made of many small, carefully connected parts.' },
  { word: 'perseverance', definition: 'Continuing even when something is difficult.' },
  { word: 'orbit', definition: 'The curved path one object follows around another.' },
  { word: 'radiant', definition: 'Shining brightly or showing great happiness.' },
  { word: 'observe', definition: 'To watch carefully and notice details.' },
  { word: 'colossal', definition: 'Extremely large.' },
  { word: 'flourish', definition: 'To grow or do very well.' },
  { word: 'habitat', definition: 'The natural home of a plant or animal.' },
  { word: 'jubilant', definition: 'Feeling or showing great joy.' },
  { word: 'ancient', definition: 'Belonging to a very long time ago.' },
  { word: 'collaborate', definition: 'To work together toward a shared goal.' },
  { word: 'telescope', definition: 'A tool that helps us see faraway objects.' },
  { word: 'enormous', definition: 'Much bigger than usual.' },
  { word: 'whimsical', definition: 'Playfully unusual or imaginative.' },
  { word: 'biodiversity', definition: 'The variety of living things in a place.' },
  { word: 'accelerate', definition: 'To move faster or make something speed up.' },
  { word: 'sanctuary', definition: 'A safe place where someone or something is protected.' },
  { word: 'remarkable', definition: 'Unusual in a way that is worth noticing.' },
  { word: 'ingenious', definition: 'Clever at inventing or solving problems.' }
]

function indexForDate(date: string, length: number): number {
  const timestamp = Date.parse(`${date}T00:00:00Z`)
  if (!Number.isFinite(timestamp)) return 0
  const day = Math.floor(timestamp / 86_400_000)
  return ((day % length) + length) % length
}

/** A reviewed joke that stays the same for a given local calendar date. */
export function jokeForDate(date: string): DailyJoke {
  return JOKES[indexForDate(date, JOKES.length)]
}

/** A reviewed, profanity-free word and definition for the local calendar date. */
export function wordForDate(date: string): DailyWord {
  return WORDS[indexForDate(date, WORDS.length)]
}

