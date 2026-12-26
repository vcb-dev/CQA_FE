import { cn } from '@/lib/utils'
import { memberName } from './api'

function initials(name: string): string {
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function MemberAvatar({
  member,
  className,
}: {
  member: { fullName: string | null; email: string; avatarUrl?: string | null }
  className?: string
}) {
  const size = cn('h-8 w-8 shrink-0 rounded-full', className)
  if (member.avatarUrl) {
    return (
      <img
        src={member.avatarUrl}
        alt=""
        className={cn(size, 'border border-slate-200 object-cover')}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        size,
        'grid place-items-center bg-indigo-50 text-[11px] font-bold text-indigo-700',
      )}
    >
      {initials(memberName(member))}
    </span>
  )
}
