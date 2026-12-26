import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import type { UserRole } from '@/features/user-access/api'

export type TeamRef = { id: string; name: string }

export type TeamViewScope = { all: boolean; team: TeamRef | null }

export type TeamMember = {
  id: number
  fullName: string | null
  email: string
  avatarUrl: string | null
  role: UserRole
  employeeType: string | null
  employeeTypeName: string | null
  isActive: boolean
}

export type Team = TeamRef & {
  orderCount: number
  members: TeamMember[]
}

export type TeamDirectory = {
  canManage: boolean
  teams: Team[]
  unassigned: TeamMember[]
}

export type TeamInput = { name: string; memberIds: number[] }

export const TEAMS_QUERY_KEY = ['teams'] as const

export function memberName(member: { fullName: string | null; email: string }): string {
  return member.fullName?.trim() || member.email.split('@')[0]
}

export function useTeams(enabled = true) {
  return useQuery({
    queryKey: TEAMS_QUERY_KEY,
    queryFn: async () => (await apiClient.get<TeamDirectory>('/cskh/teams')).data,
    staleTime: 60_000,
    enabled,
  })
}

export async function saveTeam(id: string | null, input: TeamInput): Promise<void> {
  if (id) await apiClient.patch(`/cskh/teams/${id}`, input)
  else await apiClient.post('/cskh/teams', input)
}

export async function deleteTeam(id: string): Promise<void> {
  await apiClient.delete(`/cskh/teams/${id}`)
}
