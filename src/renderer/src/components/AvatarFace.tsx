import type { PersonDto } from '@shared/types'
import { avatarDataUrl } from '@shared/avatarSvg'
import { initials } from '../lib/format'

export function AvatarFace({ person }: { person: Pick<PersonDto, 'name' | 'color' | 'avatar'> }) {
  const image = person.avatar ? avatarDataUrl(person.avatar, person.color) : null
  return image ? (
    <img
      src={image}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-avatar-character={person.avatar!.character}
      className="h-full w-full rounded-[inherit] object-contain"
    />
  ) : <>{initials(person.name)}</>
}
