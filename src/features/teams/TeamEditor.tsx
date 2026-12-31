import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Info, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { ACCOUNTS_QUERY_KEY, ROLE_LABELS } from '@/features/user-access/api'
import {
  Field,
  INPUT_CLASS,
  Modal,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '@/features/user-access/ui'
import { MemberAvatar } from './MemberAvatar'
import {
  TEAMS_QUERY_KEY,
  memberName,
  saveTeam,
  type Team,
  type TeamDirectory,
  type TeamMember,
} from './api'

type Candidate = TeamMember & { currentTeam: { id: string; name: string } | null }

export function useInvalidateTeams() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ['revenue'] })
    void queryClient.invalidateQueries({ queryKey: ['employees'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboardTrend'] })
  }
}

export function TeamEditor({
  team,
  directory,
  onClose,
}: {
  team: Team | null
  directory: TeamDirectory
  onClose: () => void
}) {
  const invalidate = useInvalidateTeams()
  const [name, setName] = useState(team?.name ?? '')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(
    () => new Set(team?.members.filter((m) => m.role !== 'admin').map((m) => m.id) ?? []),
  )

  const candidates = useMemo<Candidate[]>(() => {
    const own = (team?.members ?? []).map((m) => ({ ...m, currentTeam: team }))
    const free = directory.unassigned.map((m) => ({ ...m, currentTeam: null }))
    const others = directory.teams
      .filter((t) => t.id !== team?.id)
      .flatMap((t) => t.members.map((m) => ({ ...m, currentTeam: t })))
    return [...own, ...free, ...others].filter((m) => m.role !== 'admin')
  }, [directory, team])

  const query = search.trim().toLowerCase()
  const visible = candidates.filter(
    (m) =>
      !query ||
      m.email.toLowerCase().includes(query) ||
      m.fullName?.toLowerCase().includes(query),
  )
  const moving = candidates.filter(
    (m) => selected.has(m.id) && m.currentTeam && m.currentTeam.id !== team?.id,
  )

  const mutation = useMutation({
    mutationFn: () => saveTeam(team?.id ?? null, { name: name.trim(), memberIds: [...selected] }),
    onSuccess: () => {
      invalidate()
      toast.success(team ? 'Đã cập nhật team' : `Đã tạo team ${name.trim()}`)
      onClose()
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  })

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <Modal
      title={team ? `Sửa team ${team.name}` : 'Tạo team'}
      subtitle="Mỗi nhân viên thuộc một team."
      onClose={onClose}
      footer={
        <>
          <span className="text-[12px] text-slate-500">Đã chọn {selected.size} nhân viên</span>
          <button type="button" className={cn(SECONDARY_BUTTON, 'ml-auto')} onClick={onClose}>
            Huỷ
          </button>
          <button
            type="submit"
            form="team-form"
            className={PRIMARY_BUTTON}
            disabled={!name.trim() || mutation.isPending}
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {team ? 'Lưu' : 'Tạo team'}
          </button>
        </>
      }
    >
      <form
        id="team-form"
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim() && !mutation.isPending) mutation.mutate()
        }}
      >
        <Field label="Tên team">
          <input
            className={INPUT_CLASS}
            value={name}
            maxLength={60}
            autoFocus
            placeholder="Ví dụ: Team Hà Nội"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-slate-700">Thành viên</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className={cn(INPUT_CLASS, 'pl-9')}
              value={search}
              aria-label="Tìm nhân viên"
              placeholder="Tìm theo tên hoặc email"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <ul className="max-h-[300px] overflow-y-auto rounded-lg border border-slate-200">
            {visible.map((member) => (
              <li key={member.id} className="border-b border-slate-100 last:border-0">
                <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-indigo-600"
                    checked={selected.has(member.id)}
                    onChange={() => toggle(member.id)}
                  />
                  <MemberAvatar member={member} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-slate-900">
                      {memberName(member)}
                    </span>
                    <span className="block truncate text-[11.5px] text-slate-500">
                      {[ROLE_LABELS[member.role], member.employeeTypeName, member.email]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  {member.currentTeam && member.currentTeam.id !== team?.id && (
                    <span className="max-w-[130px] truncate text-[11.5px] text-slate-500">
                      Đang ở {member.currentTeam.name}
                    </span>
                  )}
                </label>
              </li>
            ))}
            {!visible.length && (
              <li className="px-3 py-6 text-center text-[12.5px] text-slate-500">
                {candidates.length
                  ? 'Không có nhân viên khớp từ khoá.'
                  : 'Chưa có tài khoản nhân viên. Tạo tài khoản trong Cài đặt trước.'}
              </li>
            )}
          </ul>
        </div>

        <p className="flex items-start gap-2 rounded-[10px] bg-slate-50 px-3 py-2.5 text-[12px] leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>
            {moving.length > 0 && (
              <b className="font-semibold text-slate-800">
                {moving.length} nhân viên sẽ chuyển từ team khác sang.{' '}
              </b>
            )}
            Đơn cũ chưa thuộc team nào của người mới vào sẽ được tính cho team này. Đơn đã tính cho
            team cũ thì giữ nguyên.
          </span>
        </p>
      </form>
    </Modal>
  )
}
