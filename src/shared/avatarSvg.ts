import { avatarSchema, type AvatarConfig } from './avatar'

function hairShape(avatar: AvatarConfig): string {
  const fill = avatar.hairColor
  const shapes: Record<AvatarConfig['hair'], string> = {
    none: '',
    short: '<path d="M31 57V39Q33 22 59 23Q88 22 89 49L78 42L69 46L59 36L45 47L35 44Z"/>',
    bob: '<path d="M28 78V42Q28 20 60 22Q92 22 92 45V78L81 74V48Q62 50 48 38L39 49V75Z"/>',
    curls: [35, 47, 59, 71, 83].map((left, index) => `<circle cx="${left}" cy="${index % 2 ? 31 : 36}" r="11"/>`).join(''),
    mohawk: '<path d="M45 38L48 19L55 26L62 12L67 25L76 19L75 39Z"/>',
    buns: '<circle cx="30" cy="37" r="14"/><circle cx="90" cy="37" r="14"/><path d="M32 48Q29 23 60 23Q91 23 88 48L73 42L62 33L49 43Z"/>'
  }
  return `<g fill="${fill}" stroke="#34302a" stroke-width="2">${shapes[avatar.hair]}</g>`
}

function characterShape(avatar: AvatarConfig): string {
  const fill = avatar.bodyColor
  const accent = avatar.hairColor
  const faces: Record<AvatarConfig['character'], string> = {
    person: `<circle cx="30" cy="60" r="7"/><circle cx="90" cy="60" r="7"/><rect x="32" y="28" width="56" height="62" rx="27"/>`,
    cat: '<path d="M24 50L23 17L46 34Q60 28 75 34L98 17L96 52Q106 87 60 91Q14 87 24 50Z"/><path d="M30 39L30 27L41 38M81 38L91 27L91 41" fill="#f6a5b8" stroke="none"/>',
    dog: `<ellipse cx="26" cy="54" rx="15" ry="29" fill="${accent}"/><ellipse cx="94" cy="54" rx="15" ry="29" fill="${accent}"/><rect x="30" y="29" width="60" height="61" rx="28"/><ellipse cx="60" cy="72" rx="23" ry="17" fill="#fff8ed" stroke="none"/>`,
    bunny: '<ellipse cx="42" cy="27" rx="12" ry="27" transform="rotate(-13 42 27)"/><ellipse cx="78" cy="27" rx="12" ry="27" transform="rotate(13 78 27)"/><path d="M40 10L45 36M80 10L75 36" stroke="#f6a5b8" stroke-width="8" stroke-linecap="round"/><ellipse cx="60" cy="63" rx="34" ry="29"/>',
    fox: '<path d="M23 53L22 16L47 32Q60 27 75 32L98 16L97 53L87 77L60 94L33 77Z"/><path d="M25 54L60 74L95 54L84 78L60 92L36 78Z" fill="#fff8ed" stroke="none"/>',
    bear: '<circle cx="29" cy="34" r="16"/><circle cx="91" cy="34" r="16"/><circle cx="29" cy="34" r="8" fill="#e9a7ab" stroke="none"/><circle cx="91" cy="34" r="8" fill="#e9a7ab" stroke="none"/><ellipse cx="60" cy="61" rx="35" ry="31"/><ellipse cx="60" cy="73" rx="19" ry="15" fill="#fff0d9" stroke="none"/>',
    panda: '<circle cx="29" cy="32" r="15" fill="#343044"/><circle cx="91" cy="32" r="15" fill="#343044"/><ellipse cx="60" cy="61" rx="35" ry="31"/><ellipse cx="44" cy="55" rx="12" ry="15" fill="#343044" stroke="none" transform="rotate(20 44 55)"/><ellipse cx="76" cy="55" rx="12" ry="15" fill="#343044" stroke="none" transform="rotate(-20 76 55)"/>',
    frog: '<circle cx="37" cy="39" r="18"/><circle cx="83" cy="39" r="18"/><ellipse cx="60" cy="65" rx="39" ry="27"/><circle cx="39" cy="46" r="12" fill="#fff8ed" stroke="none"/><circle cx="81" cy="46" r="12" fill="#fff8ed" stroke="none"/>',
    unicorn: `<path d="M32 49L29 23L46 35L60 26L77 35L91 23L88 53Q94 90 60 94Q26 90 32 49Z"/><path d="M51 30L60 2L70 30Z" fill="#f8cf61"/><path d="M34 48Q21 24 48 29L58 36L43 44L39 67L29 80" fill="${accent}"/><ellipse cx="65" cy="76" rx="23" ry="16" fill="#fff0e8" stroke="none"/>`,
    robot: '<path d="M60 17V28" fill="none"/><circle cx="60" cy="13" r="6" fill="#f8cf61"/><rect x="23" y="48" width="10" height="22" rx="4" fill="#f8cf61"/><rect x="87" y="48" width="10" height="22" rx="4" fill="#f8cf61"/><rect x="30" y="29" width="60" height="61" rx="17"/>'
  }
  return `<g fill="${fill}" stroke="#34302a" stroke-width="2.3" stroke-linejoin="round">${faces[avatar.character]}</g>`
}

function outfitShape(avatar: AvatarConfig): string {
  const shapes: Record<AvatarConfig['outfit'], string> = {
    tee: '<path d="M18 120L23 103L43 91Q60 99 77 91L97 103L102 120Z"/><path d="M43 92Q60 111 77 92" fill="none" stroke="#ffffff" stroke-width="3"/>',
    hoodie: '<path d="M17 120Q18 99 42 90L60 98L78 90Q102 99 103 120Z"/><path d="M42 92L50 108L60 99L70 108L78 92M50 108V116M70 108V116" fill="none" stroke="#ffffff" stroke-width="2.5"/>',
    overalls: '<path d="M18 120L24 102L44 91L60 98L76 91L96 102L102 120Z" fill="#fff0d9"/><path d="M40 94V120H80V94H70V105H50V94Z"/><circle cx="46" cy="109" r="2.5" fill="#f8cf61"/><circle cx="74" cy="109" r="2.5" fill="#f8cf61"/>',
    dress: '<path d="M29 120L43 92Q60 101 77 92L91 120Z"/><path d="M40 104H80" stroke="#fff8ed" stroke-width="4"/><path d="M60 104L49 99V109Z M60 104L71 99V109Z" fill="#fff8ed"/>'
  }
  return `<g fill="${avatar.outfitColor}" stroke="#34302a" stroke-width="2.2" stroke-linejoin="round">${shapes[avatar.outfit]}</g>`
}

function hatShape(hat: AvatarConfig['hat']): string {
  const shapes: Record<AvatarConfig['hat'], string> = {
    none: '',
    santa: '<path d="M29 30Q45 0 68 5Q89 8 94 26L81 30Q76 15 65 18L66 31Z" fill="#ef575c"/><rect x="27" y="27" width="61" height="12" rx="6" fill="#fff8ed"/><circle cx="95" cy="26" r="9" fill="#fff8ed"/>',
    elf: '<path d="M29 32L61 3Q75 16 94 10L83 29L86 34Z" fill="#57bd8f"/><path d="M28 29H87L80 40L70 31L59 40L48 31L37 40Z" fill="#ef575c"/><circle cx="95" cy="10" r="5" fill="#f8cf61"/>',
    pumpkin: '<path d="M59 15L63 6L70 9L67 19" fill="#57bd8f"/><ellipse cx="60" cy="27" rx="31" ry="16" fill="#f49b55"/><path d="M48 15Q40 27 48 39M72 15Q80 27 72 39" fill="none" stroke="#d66b37"/>',
    witch: '<path d="M34 33L64 0L79 34Z" fill="#8063b5"/><path d="M43 25L76 27L79 34H35Z" fill="#f8cf61"/><ellipse cx="60" cy="36" rx="45" ry="7" fill="#514275"/>',
    party: '<path d="M39 35L60 2L82 35Z" fill="#b8a3ef"/><circle cx="60" cy="5" r="6" fill="#f8cf61"/><circle cx="56" cy="22" r="4" fill="#fb9bb4"/><circle cx="69" cy="30" r="4" fill="#80d6b0"/><path d="M45 31L69 16" stroke="#fff8ed" stroke-width="4"/>',
    crown: '<path d="M32 14L46 26L60 8L74 26L88 14L82 40H38Z" fill="#f8cf61"/><circle cx="60" cy="30" r="4" fill="#fb9bb4"/><circle cx="43" cy="32" r="3" fill="#80c9ef"/><circle cx="77" cy="32" r="3" fill="#80c9ef"/>',
    beanie: '<path d="M29 31Q29 7 60 7Q91 7 91 31Z" fill="#80c9ef"/><circle cx="60" cy="7" r="8" fill="#fff8ed"/><rect x="27" y="28" width="66" height="13" rx="5" fill="#818cf8"/><path d="M36 31V38M47 31V38M58 31V38M69 31V38M80 31V38" stroke="#fff8ed" stroke-width="2"/>',
    flowers: [32, 46, 60, 74, 88].map((left, index) => `<g transform="translate(${left} ${index % 2 ? 25 : 29})"><circle cx="-4" cy="-4" r="5" fill="#fb9bb4"/><circle cx="4" cy="-4" r="5" fill="#b8a3ef"/><circle cx="4" cy="4" r="5" fill="#fb9bb4"/><circle cx="-4" cy="4" r="5" fill="#b8a3ef"/><circle r="4" fill="#f8cf61"/></g>`).join('')
  }
  return `<g data-hat="${hat}" stroke="#34302a" stroke-width="1.8" stroke-linejoin="round">${shapes[hat]}</g>`
}

function glassesShape(glasses: AvatarConfig['glasses'], eyeY: number): string {
  const shapes: Record<AvatarConfig['glasses'], string> = {
    none: '',
    round: `<circle cx="44" cy="${eyeY}" r="12" fill="#ffffff" fill-opacity=".16"/><circle cx="76" cy="${eyeY}" r="12" fill="#ffffff" fill-opacity=".16"/><path d="M56 ${eyeY}H64M30 ${eyeY - 3}H33M87 ${eyeY - 3}H91" fill="none"/>`,
    sunglasses: `<rect x="30" y="${eyeY - 10}" width="27" height="20" rx="7" fill="#343044"/><rect x="63" y="${eyeY - 10}" width="27" height="20" rx="7" fill="#343044"/><path d="M56 ${eyeY - 6}H64M35 ${eyeY - 5}L44 ${eyeY - 5}M68 ${eyeY - 5}L77 ${eyeY - 5}" fill="none" stroke="#fff8ed" stroke-width="2.5"/>`,
    hearts: [30, 63].map((left) => `<path d="M${left} ${eyeY - 5}C${left} ${eyeY - 19} ${left + 14} ${eyeY - 19} ${left + 14} ${eyeY - 9}C${left + 15} ${eyeY - 20} ${left + 28} ${eyeY - 18} ${left + 28} ${eyeY - 6}Q${left + 27} ${eyeY + 3} ${left + 14} ${eyeY + 12}Q${left} ${eyeY + 3} ${left} ${eyeY - 5}Z" fill="#f278a5"/>`).join('')
  }
  return `<g data-glasses="${glasses}" stroke="#343044" stroke-width="2.5" stroke-linecap="round">${shapes[glasses]}</g>`
}

export function avatarDataUrl(config: AvatarConfig, background: string): string | null {
  const parsed = avatarSchema.safeParse(config)
  if (!parsed.success) return null
  const avatar = parsed.data
  const backdrop = /^#[0-9a-f]{6}$/i.test(background) ? background : '#80c9ef'
  const eyeY = avatar.character === 'frog' ? 46 : 55
  const leftEye = avatar.character === 'frog' ? 39 : 44
  const rightEye = avatar.character === 'frog' ? 81 : 76
  const red = parseInt(avatar.bodyColor.slice(1, 3), 16)
  const green = parseInt(avatar.bodyColor.slice(3, 5), 16)
  const blue = parseInt(avatar.bodyColor.slice(5, 7), 16)
  const detailColor = 0.299 * red + 0.587 * green + 0.114 * blue < 140 ? '#fff8ed' : '#34302a'
  const eyeColor = avatar.character === 'panda' ? '#fff8ed' : avatar.character === 'frog' ? '#34302a' : detailColor
  const eyes = `<circle cx="${leftEye}" cy="${eyeY}" r="3.4" fill="${eyeColor}"/>` +
    (avatar.expression === 'wink'
      ? `<path d="M${rightEye - 5} ${eyeY + 1}Q${rightEye} ${eyeY - 5} ${rightEye + 5} ${eyeY + 1}" fill="none" stroke="${eyeColor}" stroke-width="3" stroke-linecap="round"/>`
      : `<circle cx="${rightEye}" cy="${eyeY}" r="3.4" fill="${eyeColor}"/>`)
  const mouth = avatar.expression === 'grin'
    ? `<path d="M49 75H71Q69 87 60 87Q51 87 49 75Z" fill="#fff8ed" stroke="${detailColor}" stroke-width="2"/>`
    : `<path d="M50 77Q60 86 70 77" fill="none" stroke="${detailColor}" stroke-width="2.5" stroke-linecap="round"/>`
  const nose = ['cat', 'dog', 'bunny', 'fox', 'bear', 'panda'].includes(avatar.character)
    ? `<path d="M54 65Q60 62 66 65L60 71Z" fill="${detailColor}"/>`
    : ''
  const decorations: Record<AvatarConfig['decoration'], string> = {
    none: '',
    stars: '<path d="M34 64L36 69L42 70L38 74L39 80L34 77L29 80L30 74L26 70L32 69Z M86 64L88 69L94 70L90 74L91 80L86 77L81 80L82 74L78 70L84 69Z" fill="#f8cf61"/>',
    hearts: '<path d="M29 68C29 62 35 62 36 66C38 62 44 63 43 68Q42 73 36 77Q29 73 29 68Z M77 68C77 62 83 62 84 66C86 62 92 63 91 68Q90 73 84 77Q77 73 77 68Z" fill="#ef7f9a"/>',
    freckles: [33, 39, 81, 87].map((left, index) => `<circle cx="${left}" cy="${index % 2 ? 70 : 67}" r="1.6" fill="#975d48"/>`).join('')
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" data-character="${avatar.character}"><defs><clipPath id="avatar-circle"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#avatar-circle)"><rect width="120" height="120" fill="${backdrop}"/><circle cx="96" cy="27" r="30" fill="#ffffff" opacity=".12"/>${outfitShape(avatar)}${characterShape(avatar)}${eyes}${nose}${mouth}<g>${decorations[avatar.decoration]}</g>${avatar.character === 'person' ? hairShape(avatar) : ''}${glassesShape(avatar.glasses, eyeY)}${hatShape(avatar.hat)}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
