import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { CloudWarning, PencilSimple, Plus, Trash, UsersThree, Warning } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/axios'
import { ROLE_LABELS } from '@/features/user-access/api'
import { ConfirmDialog, PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/features/user-access/ui'
import {
  CardHead,
  Chip,
  DashCard,
  EmptyBlock,
  Skeleton,
} from '@/features/dashboard/DashboardParts'
import { MemberAvatar } from './MemberAvatar'
import { TeamEditor, useInvalidateTeams } from './TeamEditor'
import { deleteTeam, memberName, useTeams, type Team, type TeamMember } from './api'

const ICON_BUTTON =
  'grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500'

function MemberRow({ member }: { member: TeamMember }) {
  return (
    <li className="flex items-center gap-2.5 border-b border-slate-100 py-2 last:border-0">
      <MemberAvatar member={member} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-medium text-slate-900">{memberName(member)}</div>
        <div className="truncate text-[11.5px] text-slate-500">
          {[member.employeeTypeName, member.isActive ? null : 'Đã khoá', member.email]
            .filter(Boolean)
            .join(' · ')}
        </div>
      </div>
      <span className="whitespace-nowrap text-[12px] text-slate-600">
        {ROLE_LABELS[member.role]}
      </span>
    </li>
  )
}

function TeamCard({
  team,
  canManage,
  onEdit,
  onDelete,
}: {
  team: Team
  canManage: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const hasLeader = team.members.some((m) => m.role === 'leader' || m.role === 'manager')
  const titleId = `team-${team.id}`
  return (
    <DashCard labelledBy={titleId} className="flex flex-col">
      <CardHead
        id={titleId}
        title={team.name}
        subtitle={`${team.members.length} thành viên · ${team.orderCount.toLocaleString('vi-VN')} đơn đã ghi nhận`}
        right={
          canManage ? (
            <>
              <button
                type="button"
                className={ICON_BUTTON}
                onClick={onEdit}
                aria-label={`Sửa team ${team.name}`}
              >
                <PencilSimple size={15} />
              </button>
              <button
                type="button"
                className={ICON_BUTTON}
                onClick={onDelete}
                aria-label={`Xoá team ${team.name}`}
              >
                <Trash size={15} />
              </button>
            </>
          ) : null
        }
      />
      {!hasLeader && (
        <div className="px-[18px] pt-2.5">
          <Chip tone="warn" icon={<Warning size={13} weight="bold" />}>
            Chưa có trưởng nhóm
          </Chip>
        </div>
      )}
      <ul className="max-h-[320px] overflow-y-auto px-[18px] pb-3 pt-2">
        {team.members.map((member) => (
          <MemberRow key={member.id} member={member} />
        ))}
        {!team.members.length && (
          <li className="py-5 text-center text-[12.5px] text-slate-500">Team chưa có thành viên</li>
        )}
      </ul>
    </DashCard>
  )
}

export function TeamsPanel() {
  const invalidate = useInvalidateTeams()
  const { data, isPending, isError, error, refetch } = useTeams()
  const [editing, setEditing] = useState<{ team: Team | null } | null>(null)
  const [deleting, setDeleting] = useState<Team | null>(null)

  const removal = useMutation({
    mutationFn: (team: Team) => deleteTeam(team.id),
    onSuccess: (_, team) => {
      invalidate()
      setDeleting(null)
      toast.success(`Đã xoá team ${team.name}`)
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  })

  if (isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-[220px] rounded-[12px]" />
        ))}
      </div>
    )
  }

  if (isError || !data) {
    return (
      <DashCard>
        <EmptyBlock
          tone="bad"
          icon={<CloudWarning weight="duotone" />}
          title="Không tải được danh sách team"
          actions={
            <button type="button" className={SECONDARY_BUTTON} onClick={() => void refetch()}>
              Thử lại
            </button>
          }
        >
          {getApiErrorMessage(error)}
        </EmptyBlock>
      </DashCard>
    )
  }

  const { canManage, teams, unassigned } = data
  const createButton = (
    <button type="button" className={PRIMARY_BUTTON} onClick={() => setEditing({ team: null })}>
      <Plus size={15} weight="bold" />
      Tạo team
    </button>
  )

  return (
    <div className="flex flex-col gap-4">
      {teams.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[12.5px] text-slate-600">
            Trưởng nhóm chỉ xem được doanh thu và hiệu suất của team mình.
          </p>
          {canManage && <div className="ml-auto">{createButton}</div>}
        </div>
      )}

      {teams.length === 0 ? (
        <DashCard>
          <EmptyBlock
            icon={<UsersThree weight="duotone" />}
            title={canManage ? 'Chưa có team nào' : 'Bạn chưa thuộc team nào'}
            actions={canManage ? createButton : null}
          >
            {canManage
              ? 'Tạo team rồi xếp sale và editor vào để xem doanh thu theo team.'
              : 'Nhờ quản lý xếp bạn vào team để xem thành viên và doanh thu của team.'}
          </EmptyBlock>
        </DashCard>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              canManage={canManage}
              onEdit={() => setEditing({ team })}
              onDelete={() => setDeleting(team)}
            />
          ))}
        </div>
      )}

      {canManage && unassigned.length > 0 && (
        <DashCard labelledBy="unassignedTitle">
          <CardHead
            id="unassignedTitle"
            title="Chưa có team"
            subtitle={`${unassigned.length} nhân viên đang hoạt động chưa được xếp team`}
          />
          <ul className="grid gap-x-8 px-[18px] pb-3 pt-2 md:grid-cols-2 xl:grid-cols-3">
            {unassigned.map((member) => (
              <MemberRow key={member.id} member={member} />
            ))}
          </ul>
        </DashCard>
      )}

      {editing && (
        <TeamEditor team={editing.team} directory={data} onClose={() => setEditing(null)} />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={`Xoá team ${deleting?.name ?? ''}?`}
        description={
          deleting
            ? `${deleting.members.length} thành viên và ${deleting.orderCount.toLocaleString('vi-VN')} đơn của team sẽ chuyển về “Chưa có team”. Tài khoản và đơn hàng không bị xoá.`
            : null
        }
        confirmLabel="Xoá team"
        pending={removal.isPending}
        onConfirm={() => deleting && removal.mutate(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
