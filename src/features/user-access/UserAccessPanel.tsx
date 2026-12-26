import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Check,
  Globe,
  Loader2,
  Lock,
  Pencil,
  Search,
  UserPlus,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Pagination } from '@/components/Pagination'
import { useDebounce } from '@/hooks/useDebounce'
import { getApiErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import {
  CSKH_PAGES_LITE_QUERY_KEY,
  fetchCskhPages,
  type CskhPage,
} from '@/features/cskh-quality/api'
import {
  PLATFORM_LABELS,
  PlatformGlyph,
  groupPagesByPlatform,
  pageBucket,
  type PlatformKey,
} from '@/features/cskh-quality/cskhPlatform'
import { Skeleton } from '@/features/dashboard/DashboardParts'
import { MemberAvatar } from '@/features/teams/MemberAvatar'
import { TEAMS_QUERY_KEY, memberName } from '@/features/teams/api'
import {
  ACCOUNTS_QUERY_KEY,
  CURRENT_USER_QUERY_KEY,
  EMPLOYEE_TYPES_QUERY_KEY,
  PASSWORD_RULE,
  ROLE_LABELS,
  ROLE_ORDER,
  assignAccountPages,
  assignableRoles,
  canDeleteAccount,
  canEditAccount,
  deleteAccount,
  hasAnyPermission,
  hasPermission,
  createAccount,
  fetchAccounts,
  updateAccount,
  useCurrentUserProfile,
  useEmployeeTypes,
  type Account,
  type AccountInput,
  type AccountQuery,
  type AccountState,
  type CurrentUserProfile,
  type EmployeeType,
  type UserRole,
} from './api'
import { ConfirmDialog, Field, INPUT_CLASS, Modal, PRIMARY_BUTTON, SECONDARY_BUTTON } from './ui'

const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  manager: 'bg-violet-50 text-violet-700 ring-violet-200',
  leader: 'bg-sky-50 text-sky-700 ring-sky-200',
  staff: 'bg-slate-100 text-slate-700 ring-slate-200',
  user: 'bg-slate-50 text-slate-500 ring-slate-200',
}

const ROLE_SCOPE: Record<UserRole, string> = {
  admin: 'Toàn quyền hệ thống, không giới hạn được',
  manager: 'Mặc định: cấp tài khoản, phân kênh, quản lý kết nối kênh',
  leader: 'Mặc định: làm việc trên mọi kênh của team mình, phân kênh cho người trong team',
  staff: 'Mặc định: chat, gắn nhãn, tạo đơn trên kênh được giao',
  user: 'Mặc định: chỉ xem hội thoại trên kênh được giao',
}

const PLATFORM_TONE: Record<PlatformKey, string> = {
  facebook: 'bg-blue-50 text-blue-600',
  instagram: 'bg-pink-50 text-pink-600',
  tiktok: 'bg-slate-900 text-white',
  threads: 'bg-slate-100 text-slate-700',
  youtube: 'bg-red-50 text-red-600',
}

type AccountView = 'all' | AccountState | UserRole

const NOT_SET = '-'
const NO_FILTERS = { teamId: '', employeeType: '', view: 'all' as AccountView }

function usePagesLite() {
  return useQuery({
    queryKey: CSKH_PAGES_LITE_QUERY_KEY,
    queryFn: () => fetchCskhPages({ lite: true }),
    staleTime: 300_000,
  })
}

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
        ROLE_BADGE[role],
      )}
    >
      {ROLE_LABELS[role]}
    </span>
  )
}

function PageAvatar({ page }: { page: Pick<CskhPage, 'platform' | 'pagePictureUrl'> }) {
  const [broken, setBroken] = useState(false)
  const bucket = pageBucket(page.platform)
  if (page.pagePictureUrl && !broken) {
    return (
      <img
        src={page.pagePictureUrl}
        alt=""
        onError={() => setBroken(true)}
        className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
      />
    )
  }
  return (
    <span
      className={cn(
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
        PLATFORM_TONE[bucket],
      )}
    >
      <PlatformGlyph name={bucket} />
    </span>
  )
}

function AccountFormDialog({
  me,
  account,
  employeeTypes,
  onClose,
  onSaved,
  onDeleted,
}: {
  me: CurrentUserProfile
  account: Account | null
  employeeTypes: EmployeeType[]
  onClose: () => void
  onSaved: (account: Account, created: boolean) => void
  onDeleted: (account: Account) => void
}) {
  const isSelf = account?.id === me.id
  const canDelete = !!account && canDeleteAccount(me, account)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const allowedRoles = assignableRoles(me.role)
  const roleOptions =
    account && !allowedRoles.includes(account.role) ? [account.role, ...allowedRoles] : allowedRoles
  const [fullName, setFullName] = useState(account?.fullName ?? '')
  const [email, setEmail] = useState(account?.email ?? '')
  const [phoneNumber, setPhoneNumber] = useState(account?.phoneNumber ?? '')
  const [role, setRole] = useState<UserRole>(account?.role ?? 'staff')
  const [employeeType, setEmployeeType] = useState<string>(account?.employeeType ?? '')
  const typeOptions =
    employeeType && !employeeTypes.some((t) => t.key === employeeType)
      ? [...employeeTypes, { key: employeeType, name: employeeType } as EmployeeType]
      : employeeTypes
  const [password, setPassword] = useState('')
  const [isActive, setIsActive] = useState(account?.isActive ?? true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => {
      if (!account) {
        return createAccount({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          phoneNumber: phoneNumber.trim() || undefined,
          role,
          employeeType: employeeType || undefined,
        })
      }
      const input: AccountInput = {}
      if (fullName.trim() !== (account.fullName ?? '')) input.fullName = fullName.trim()
      if (email.trim().toLowerCase() !== account.email.toLowerCase()) input.email = email.trim()
      if (phoneNumber.trim() !== (account.phoneNumber ?? '')) input.phoneNumber = phoneNumber.trim()
      if (role !== account.role) input.role = role
      if ((employeeType || null) !== (account.employeeType ?? null)) {
        input.employeeType = employeeType || null
      }
      if (password) input.password = password
      if (isActive !== account.isActive) input.isActive = isActive
      return updateAccount(account.id, input)
    },
    onSuccess: (saved) => onSaved(saved, !account),
    onError: (err) => setError(getApiErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteAccount(account!.id),
    onSuccess: () => {
      setConfirmDelete(false)
      onDeleted(account!)
    },
    onError: (err) => {
      setConfirmDelete(false)
      setError(getApiErrorMessage(err))
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!fullName.trim()) return setError('Nhập họ tên')
    if (!email.trim()) return setError('Nhập email đăng nhập')
    if ((!account || password) && !PASSWORD_RULE.test(password)) {
      return setError('Mật khẩu 6–50 ký tự, có ít nhất 1 chữ hoa, 1 chữ thường và 1 số')
    }
    mutation.mutate()
  }

  return (
    <Modal
      title={account ? 'Sửa tài khoản' : 'Cấp tài khoản mới'}
      subtitle={
        account
          ? account.email
          : 'Người dùng đăng nhập bằng email và mật khẩu bạn đặt ở đây.'
      }
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-[12px] text-slate-500">
            {isSelf && 'Bạn đang sửa tài khoản của chính mình'}
            {canDelete && (
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  setError(null)
                  setConfirmDelete(true)
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                Xoá tài khoản
              </button>
            )}
          </span>
          <button type="button" className={SECONDARY_BUTTON} onClick={onClose}>
            Hủy
          </button>
          <button
            type="submit"
            form="account-form"
            className={PRIMARY_BUTTON}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {account ? 'Lưu thay đổi' : 'Cấp tài khoản'}
          </button>
        </>
      }
    >
      <form id="account-form" onSubmit={submit} className="flex flex-col gap-3.5">
        <Field label="Họ tên">
          <input
            className={INPUT_CLASS}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={100}
            placeholder="Nguyễn Văn A"
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Email đăng nhập">
            <input
              className={INPUT_CLASS}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nhanvien@vienchibao.com"
              autoComplete="off"
            />
          </Field>
          <Field label="Số điện thoại">
            <input
              className={INPUT_CLASS}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              maxLength={30}
              placeholder="Không bắt buộc"
            />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Vai trò">
            <select
              className={INPUT_CLASS}
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              disabled={isSelf}
            >
              {roleOptions.map((option) => (
                <option key={option} value={option} disabled={!allowedRoles.includes(option)}>
                  {ROLE_LABELS[option]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Loại nhân viên">
            <select
              className={INPUT_CLASS}
              value={employeeType}
              onChange={(e) => setEmployeeType(e.target.value)}
              disabled={isSelf}
            >
              <option value="">Chưa phân loại</option>
              {typeOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="-mt-2 text-[11px] leading-snug text-slate-400">
          {isSelf
            ? 'Không thể tự đổi vai trò và loại nhân viên của chính mình.'
            : `${ROLE_SCOPE[role]}. Quyền theo vai trò và loại nhân viên chỉnh ở tab Phân quyền vai trò.`}
        </p>
        <Field
          label={account ? 'Đặt lại mật khẩu' : 'Mật khẩu'}
          hint={
            account
              ? 'Để trống nếu không đổi. 6–50 ký tự, có chữ hoa, chữ thường và số.'
              : '6–50 ký tự, có ít nhất 1 chữ hoa, 1 chữ thường và 1 số.'
          }
        >
          <input
            className={INPUT_CLASS}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            placeholder={account ? '••••••••' : ''}
          />
        </Field>
        {account && !isSelf && (
          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-indigo-600"
              checked={!isActive}
              onChange={(e) => setIsActive(!e.target.checked)}
            />
            <span>
              <span className="block text-[13px] font-medium text-slate-800">Khóa tài khoản</span>
              <span className="block text-[11px] text-slate-500">
                Người dùng bị đăng xuất và không đăng nhập lại được cho tới khi mở khóa.
              </span>
            </span>
          </label>
        )}
        {error && (
          <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[12px] text-red-600">
            {error}
          </div>
        )}
      </form>
      {account && (
        <ConfirmDialog
          open={confirmDelete}
          title="Xoá tài khoản?"
          description={
            <>
              Tài khoản <span className="font-semibold text-slate-800">{account.fullName || account.email}</span>
              {account.fullName && <> ({account.email})</>} sẽ bị xoá vĩnh viễn và không thể khôi phục.
            </>
          }
          confirmLabel="Xoá vĩnh viễn"
          pending={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate()}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </Modal>
  )
}

function ChannelAssignDialog({
  account,
  pages,
  pagesLoading,
  onClose,
  onSaved,
}: {
  account: Account
  pages: CskhPage[]
  pagesLoading: boolean
  onClose: () => void
  onSaved: (pageIds: string[]) => void
}) {
  const [selected, setSelected] = useState(() => new Set(account.assignedPageIds))
  const [search, setSearch] = useState('')
  const [platform, setPlatform] = useState<'all' | PlatformKey>('all')
  const [picked, setPicked] = useState<Set<string> | null>(null)

  const knownIds = useMemo(() => new Set(pages.map((p) => p.pageId)), [pages])
  const platforms = useMemo(() => groupPagesByPlatform(pages).map((g) => g.key), [pages])
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return pages.filter(
      (p) =>
        (!picked || picked.has(p.pageId)) &&
        (platform === 'all' || pageBucket(p.platform) === platform) &&
        (!query || (p.pageName ?? '').toLowerCase().includes(query) || p.pageId.includes(query)),
    )
  }, [pages, picked, platform, search])
  const groups = useMemo(() => groupPagesByPlatform(visible), [visible])
  const selectedKnown = useMemo(
    () => [...selected].filter((id) => knownIds.has(id)),
    [selected, knownIds],
  )
  const original = useMemo(() => new Set(account.assignedPageIds), [account.assignedPageIds])
  const dirty =
    selectedKnown.length !== original.size || selectedKnown.some((id) => !original.has(id))

  const setMany = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })

  const mutation = useMutation({
    mutationFn: () => assignAccountPages(account.id, selectedKnown),
    onSuccess: (result) => onSaved(result.pageIds),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  })

  const visibleIds = visible.map((p) => p.pageId)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id))

  return (
    <Modal
      title="Phân kênh làm việc"
      subtitle={
        <>
          {account.fullName || account.email} · <RoleBadge role={account.role} />
          {account.team && <> · {account.team.name}</>}
        </>
      }
      onClose={onClose}
      className="w-[min(640px,94vw)]"
      footer={
        <>
          <span className="mr-auto text-[12px] text-slate-600">
            Đã chọn <strong className="text-slate-900">{selectedKnown.length}</strong>/{pages.length} kênh
          </span>
          <button type="button" className={SECONDARY_BUTTON} onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className={PRIMARY_BUTTON}
            disabled={!dirty || mutation.isPending || pagesLoading}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu phân kênh
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-[12px] leading-relaxed text-slate-500">
          {account.channelScope === 'team'
            ? 'Người này tự động thấy mọi kênh đang giao cho thành viên trong team. Ở đây chỉ cần chọn những kênh người này trực tiếp phụ trách.'
            : 'Nhân viên chỉ thấy danh sách page, hội thoại, bình luận và nhận thông báo realtime của các kênh được chọn.'}{' '}
          Thay đổi có hiệu lực trong vòng 30 giây.
        </p>
        <div className="sticky -top-4 z-10 -mx-5 flex flex-col gap-2.5 border-b border-slate-100 bg-white px-5 pb-3 pt-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            label="Tìm theo tên kênh hoặc ID"
            autoFocus
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChip
              active={!picked && platform === 'all'}
              onClick={() => {
                setPicked(null)
                setPlatform('all')
              }}
            >
              Tất cả
            </FilterChip>
            {selectedKnown.length > 0 || picked ? (
              <FilterChip
                active={!!picked}
                count={selectedKnown.length}
                icon={<Check className="h-3.5 w-3.5" />}
                onClick={() => setPicked(picked ? null : new Set(selectedKnown))}
              >
                Đã chọn
              </FilterChip>
            ) : null}
            {platforms.map((key) => (
              <FilterChip
                key={key}
                active={platform === key}
                icon={<PlatformGlyph name={key} className="h-3 w-3" />}
                onClick={() => setPlatform(platform === key ? 'all' : key)}
              >
                {PLATFORM_LABELS[key]}
              </FilterChip>
            ))}
            <button
              type="button"
              className="ml-auto text-[12px] font-medium text-indigo-600 hover:text-indigo-500 disabled:text-slate-300"
              disabled={!visibleIds.length}
              onClick={() => setMany(visibleIds, !allVisibleSelected)}
            >
              {allVisibleSelected ? 'Bỏ chọn danh sách đang lọc' : 'Chọn tất cả đang lọc'}
            </button>
          </div>
        </div>

        {pagesLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải danh sách kênh…
          </div>
        ) : !groups.length ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-[13px] text-slate-500">
            {pages.length ? 'Không có kênh khớp bộ lọc' : 'Chưa có kênh nào được kết nối'}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {groups.map((group) => {
              const ids = group.pages.map((p) => p.pageId)
              const groupChecked = ids.filter((id) => selected.has(id)).length
              return (
                <section key={group.key}>
                  <div className="mb-1 flex items-center gap-2 px-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {group.label}
                    </span>
                    <span className="text-[11px] tabular-nums text-slate-500">
                      {groupChecked}/{ids.length}
                    </span>
                    <button
                      type="button"
                      className="ml-auto text-[11px] font-medium text-slate-500 hover:text-indigo-600"
                      onClick={() => setMany(ids, groupChecked < ids.length)}
                    >
                      {groupChecked < ids.length ? 'Chọn cả nhóm' : 'Bỏ chọn nhóm'}
                    </button>
                  </div>
                  <div className="flex flex-col">
                    {group.pages.map((page) => {
                      const checked = selected.has(page.pageId)
                      return (
                        <label
                          key={page.pageId}
                          className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition',
                            checked ? 'bg-indigo-50/70' : 'hover:bg-slate-50',
                          )}
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-indigo-600"
                            checked={checked}
                            onChange={() => setMany([page.pageId], !checked)}
                          />
                          <PageAvatar page={page} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-slate-800">
                              {page.pageName || page.pageId}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">
                              {page.pageId}
                              {!page.enabled && ' · đang tắt đồng bộ'}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </div>
    </Modal>
  )
}

function SearchInput({
  value,
  onChange,
  label,
  autoFocus,
  className,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  autoFocus?: boolean
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        className={cn(INPUT_CLASS, 'pl-9 placeholder:text-slate-500', value && 'pr-9')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        autoFocus={autoFocus}
      />
      {value && (
        <button
          type="button"
          aria-label="Xoá từ khoá"
          onClick={() => onChange('')}
          className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  className,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  children: ReactNode
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        INPUT_CLASS,
        value && 'border-indigo-300 bg-indigo-50 font-medium text-indigo-700',
        className,
      )}
    >
      {children}
    </select>
  )
}

function FilterChip({
  active,
  tone = 'indigo',
  count,
  icon,
  onClick,
  children,
}: {
  active: boolean
  tone?: 'indigo' | 'amber'
  count?: number
  icon?: ReactNode
  onClick: () => void
  children: ReactNode
}) {
  const amber = tone === 'amber'
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
        amber
          ? active
            ? 'border-amber-400 bg-amber-100 text-amber-900'
            : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
          : active
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
            : 'border-slate-200 text-slate-600 hover:bg-slate-50',
      )}
    >
      {icon}
      {children}
      {count != null && (
        <span className={cn('tabular-nums', !amber && !active && 'text-slate-500')}>{count}</span>
      )}
    </button>
  )
}

function assignedChannels(account: Account, pageById: Map<string, CskhPage>) {
  const pageIds = [...new Set([...account.assignedPageIds, ...(account.teamPageIds ?? [])])]
  const known = pageIds.map((id) => pageById.get(id)).filter((p): p is CskhPage => Boolean(p))
  return { known, count: pageById.size ? known.length : pageIds.length }
}

function ChannelSummary({
  account,
  pageById,
}: {
  account: Account
  pageById: Map<string, CskhPage>
}) {
  if (account.channelScope === 'all') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12.5px] text-slate-600">
        <Globe className="h-3.5 w-3.5 text-slate-500" /> Tất cả kênh
      </span>
    )
  }
  const { known, count } = assignedChannels(account, pageById)
  if (!count) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-amber-700">
        <AlertTriangle className="h-3.5 w-3.5" /> Chưa phân kênh
      </span>
    )
  }
  const names = known.map((page) => page.pageName || page.pageId)
  return (
    <div className="min-w-0" title={names.join('\n')}>
      <div className="flex items-center gap-1.5 text-[13px] font-medium tabular-nums text-slate-800">
        {count} kênh{account.channelScope === 'team' && ' của team'}
        <span className="flex items-center gap-1 text-slate-500">
          {groupPagesByPlatform(known).map((group) => (
            <PlatformGlyph key={group.key} name={group.key} className="h-3 w-3" />
          ))}
        </span>
      </div>
      <div className="truncate text-[12px] text-slate-500">{names.join(', ')}</div>
    </div>
  )
}

function AccountRow({
  account,
  isMe,
  typeName,
  pageById,
  reserveEdit,
  onAssign,
  onEdit,
}: {
  account: Account
  isMe: boolean
  typeName?: string
  pageById: Map<string, CskhPage>
  reserveEdit: boolean
  onAssign?: () => void
  onEdit?: () => void
}) {
  const needsChannels =
    account.isActive &&
    account.channelScope !== 'all' &&
    !assignedChannels(account, pageById).count
  return (
    <tr className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/70">
      <td className="py-2 pl-4 pr-3">
        <div className="flex items-center gap-2.5">
          <MemberAvatar member={account} className={cn(!account.isActive && 'grayscale')} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'truncate text-[13px] font-semibold',
                  account.isActive ? 'text-slate-900' : 'text-slate-500',
                )}
                title={memberName(account)}
              >
                {memberName(account)}
              </span>
              {isMe && (
                <span className="shrink-0 rounded bg-slate-100 px-1.5 text-[11px] font-medium text-slate-600">
                  Bạn
                </span>
              )}
              {!account.isActive && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-slate-100 px-1.5 text-[11px] font-medium text-slate-600">
                  <Lock className="h-3 w-3" /> Đã khóa
                </span>
              )}
            </div>
            <div className="truncate text-[12px] text-slate-500" title={account.email}>
              {account.email}
            </div>
          </div>
        </div>
      </td>
      <td className="py-2 pr-3 text-[13px]">
        {account.team ? (
          <span className="line-clamp-2 text-slate-800">{account.team.name}</span>
        ) : (
          <span className="text-slate-500">{account.role === 'admin' ? '—' : 'Chưa có team'}</span>
        )}
      </td>
      <td className="py-2 pr-3">
        <RoleBadge role={account.role} />
        {typeName && <div className="mt-0.5 truncate text-[12px] text-slate-600">{typeName}</div>}
      </td>
      <td className="py-2 pr-3">
        <ChannelSummary account={account} pageById={pageById} />
      </td>
      <td className="py-2 pr-4">
        <div className="flex items-center justify-end gap-1">
          {onAssign && (
            <button
              type="button"
              onClick={onAssign}
              aria-label={`Phân kênh cho ${memberName(account)}`}
              className={cn(
                'inline-flex h-8 items-center whitespace-nowrap rounded-lg border px-2.5 text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
                needsChannels
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700',
              )}
            >
              Phân kênh
            </button>
          )}
          {onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Sửa ${account.email}`}
              title="Sửa tài khoản"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
            >
              <Pencil className="h-4 w-4" />
            </button>
          ) : (
            reserveEdit && <span className="w-8" />
          )}
        </div>
      </td>
    </tr>
  )
}

function AccountRowSkeleton() {
  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="py-2 pl-4 pr-3">
        <div className="flex h-[38px] items-center gap-2.5">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-2.5 w-40" />
          </div>
        </div>
      </td>
      <td className="pr-3">
        <Skeleton className="h-3 w-28" />
      </td>
      <td className="pr-3">
        <Skeleton className="h-4 w-16" />
      </td>
      <td className="pr-3">
        <Skeleton className="h-3 w-40" />
      </td>
      <td className="pr-4">
        <Skeleton className="ml-auto h-7 w-24" />
      </td>
    </tr>
  )
}

function AccountsManager({ me }: { me: CurrentUserProfile }) {
  const queryClient = useQueryClient()
  const { data: pagesData, isLoading: pagesLoading } = usePagesLite()
  const pages = useMemo(() => pagesData?.pages ?? [], [pagesData])
  const pageById = useMemo(() => new Map(pages.map((p) => [p.pageId, p])), [pages])
  const { data: employeeTypes = [] } = useEmployeeTypes()
  const typeName = useMemo(
    () => new Map(employeeTypes.map((t) => [t.key, t.name])),
    [employeeTypes],
  )

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [editing, setEditing] = useState<Account | 'new' | null>(null)
  const [assigning, setAssigning] = useState<Account | null>(null)
  const canManage = hasPermission(me, 'account.manage')
  const canAssign = hasPermission(me, 'account.assign_channels')
  const allChannels = hasPermission(me, 'channel.all')

  const { teamId, employeeType, view } = filters
  const debouncedSearch = useDebounce(search.trim(), 300)
  const filterKey = [debouncedSearch, teamId, employeeType, view].join('|')
  const [paging, setPaging] = useState({ filterKey, page: 1 })
  const page = paging.filterKey === filterKey ? paging.page : 1

  const params: AccountQuery = {
    page,
    search: debouncedSearch || undefined,
    teamId: teamId || undefined,
    employeeType: employeeType || undefined,
    role: view === 'all' || view === 'unassigned' || view === 'locked' ? undefined : view,
    state: view === 'unassigned' || view === 'locked' ? view : undefined,
  }
  const { data, isError, error, isPlaceholderData, isFetching, refetch } = useQuery({
    queryKey: [...ACCOUNTS_QUERY_KEY, params],
    queryFn: () => fetchAccounts(params),
    placeholderData: keepPreviousData,
  })
  const accounts = data?.data ?? []
  const counts = data?.counts
  const pagination = data?.pagination
  const filtered = !!search.trim() || !!teamId || !!employeeType || view !== 'all'

  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 })
  }, [pagination?.page, filterKey])

  const setFilter = (patch: Partial<typeof NO_FILTERS>) =>
    setFilters((prev) => ({ ...prev, ...patch }))
  const clearFilters = () => {
    setSearch('')
    setFilters(NO_FILTERS)
  }

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: EMPLOYEE_TYPES_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ['cskh', 'inbox', 'labels', 'closers'] })
    void queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY })
    return queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY })
  }

  const handleSaved = (saved: Account, created: boolean) => {
    setEditing(null)
    void refresh()
    if (saved.id === me.id) {
      void queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY })
    }
    if (created && saved.channelScope === 'assigned') {
      toast.success('Đã cấp tài khoản — chọn kênh làm việc cho nhân viên')
      setAssigning(saved)
      return
    }
    if (created && saved.channelScope === 'team') {
      toast.success('Đã cấp tài khoản — xếp vào team để thấy kênh của team')
      return
    }
    toast.success(created ? 'Đã cấp tài khoản' : 'Đã cập nhật tài khoản')
  }

  const handleDeleted = (deleted: Account) => {
    setEditing(null)
    void refresh()
    toast.success(`Đã xoá tài khoản ${deleted.email}`)
  }

  return (
    <div className="flex min-h-[460px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0 flex-1 basis-80">
          <h3 className="text-[15px] font-bold text-slate-900">Tài khoản & phân kênh</h3>
          <p className="mt-0.5 max-w-[620px] text-[12px] leading-relaxed text-slate-500">
            {allChannels
              ? 'Cấp, khoá tài khoản và phân kênh làm việc. Trưởng nhóm thấy mọi kênh của team mình; nhân viên chỉ thấy và xử lý hội thoại trên các kênh được giao.'
              : 'Tài khoản và kênh làm việc trong team của bạn. Nhân viên chỉ thấy và xử lý hội thoại trên các kênh được giao.'}
          </p>
        </div>
        {canManage && (
          <button type="button" className={PRIMARY_BUTTON} onClick={() => setEditing('new')}>
            <UserPlus className="h-4 w-4" /> Cấp tài khoản
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-b border-slate-200 px-4 pb-3 pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            label="Tìm tên, email, số điện thoại"
            className="w-full sm:w-64"
          />
          {allChannels && (
            <FilterSelect
              label="Lọc theo team"
              value={teamId}
              onChange={(value) => setFilter({ teamId: value })}
              className="w-full sm:w-56"
            >
              <option value="">Mọi team</option>
              {data?.teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
              <option value={NOT_SET}>Chưa có team</option>
            </FilterSelect>
          )}
          {employeeTypes.length > 0 && (
            <FilterSelect
              label="Lọc theo loại nhân viên"
              value={employeeType}
              onChange={(value) => setFilter({ employeeType: value })}
              className="w-full sm:w-44"
            >
              <option value="">Mọi loại nhân viên</option>
              {employeeTypes.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.name}
                </option>
              ))}
              <option value={NOT_SET}>Chưa phân loại</option>
            </FilterSelect>
          )}
          {filtered && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" /> Xoá bộ lọc
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <FilterChip
            active={view === 'all'}
            count={counts?.all}
            onClick={() => setFilter({ view: 'all' })}
          >
            Tất cả
          </FilterChip>
          {ROLE_ORDER.filter(
            (role) => allChannels || view === role || !!counts?.roles[role],
          ).map((role) => (
            <FilterChip
              key={role}
              active={view === role}
              count={counts?.roles[role]}
              onClick={() => setFilter({ view: role })}
            >
              {ROLE_LABELS[role]}
            </FilterChip>
          ))}
          {(!!counts?.unassigned || view === 'unassigned') && (
            <FilterChip
              active={view === 'unassigned'}
              tone="amber"
              count={counts?.unassigned}
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
              onClick={() => setFilter({ view: 'unassigned' })}
            >
              Chưa phân kênh
            </FilterChip>
          )}
          {(!!counts?.locked || view === 'locked') && (
            <FilterChip
              active={view === 'locked'}
              count={counts?.locked}
              icon={<Lock className="h-3.5 w-3.5" />}
              onClick={() => setFilter({ view: 'locked' })}
            >
              Đã khóa
            </FilterChip>
          )}
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-auto" aria-busy={isFetching}>
        {isError && !data ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <p className="text-[13px] text-red-700">{getApiErrorMessage(error)}</p>
            <button type="button" className={SECONDARY_BUTTON} onClick={() => void refetch()}>
              Thử lại
            </button>
          </div>
        ) : data && !accounts.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <p className="text-[13px] text-slate-600">Không có tài khoản khớp bộ lọc</p>
            {filtered && (
              <button type="button" className={SECONDARY_BUTTON} onClick={clearFilters}>
                Xoá bộ lọc
              </button>
            )}
          </div>
        ) : (
          <table className="w-full min-w-[760px] table-fixed text-left">
            <colgroup>
              <col className="w-[27%]" />
              <col className="w-[20%]" />
              <col className="w-[112px]" />
              <col />
              <col className="w-[136px]" />
            </colgroup>
            <thead className="sticky top-0 z-10 bg-white shadow-[inset_0_-1px_0_var(--color-slate-200)]">
              <tr className="text-[12px] text-slate-600">
                <th className="py-2 pl-4 pr-3 font-medium">Tài khoản</th>
                <th className="py-2 pr-3 font-medium">Team</th>
                <th className="py-2 pr-3 font-medium">Vai trò</th>
                <th className="py-2 pr-3 font-medium">Kênh làm việc</th>
                <th className="py-2 pr-4">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody className={cn('transition-opacity', isPlaceholderData && 'opacity-50')}>
              {data
                ? accounts.map((account) => (
                    <AccountRow
                      key={account.id}
                      account={account}
                      isMe={account.id === me.id}
                      typeName={
                        account.employeeType
                          ? (typeName.get(account.employeeType) ?? account.employeeType)
                          : undefined
                      }
                      pageById={pageById}
                      reserveEdit={canManage}
                      onAssign={
                        canAssign && account.channelScope !== 'all'
                          ? () => setAssigning(account)
                          : undefined
                      }
                      onEdit={canEditAccount(me, account) ? () => setEditing(account) : undefined}
                    />
                  ))
                : Array.from({ length: 8 }, (_, i) => <AccountRowSkeleton key={i} />)}
            </tbody>
          </table>
        )}
      </div>

      {pagination && (
        <div className="border-t border-slate-200 px-4 py-2">
          <Pagination
            {...pagination}
            unit="tài khoản"
            onChange={(next) => setPaging({ filterKey, page: next })}
          />
        </div>
      )}

      {editing && (
        <AccountFormDialog
          me={me}
          account={editing === 'new' ? null : editing}
          employeeTypes={employeeTypes}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
      {assigning && (
        <ChannelAssignDialog
          account={assigning}
          pages={pages}
          pagesLoading={pagesLoading}
          onClose={() => setAssigning(null)}
          onSaved={(pageIds) => {
            setAssigning(null)
            void refresh()
            toast.success(
              pageIds.length
                ? `Đã giao ${pageIds.length} kênh cho ${assigning.fullName || assigning.email}`
                : `Đã gỡ toàn bộ kênh của ${assigning.fullName || assigning.email}`,
            )
          }}
        />
      )}
    </div>
  )
}

function MyChannelsCard({ me }: { me: CurrentUserProfile }) {
  const { data, isLoading } = usePagesLite()
  const groups = useMemo(() => groupPagesByPlatform(data?.pages ?? []), [data])
  const allChannels = hasPermission(me, 'channel.all')

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="border-b border-slate-100 pb-3">
        <h3 className="text-[15px] font-bold text-slate-900">Kênh làm việc của bạn</h3>
        <p className="mt-0.5 text-[12px] text-slate-500">
          Bạn đăng nhập với vai trò <RoleBadge role={me.role} />
          {allChannels
            ? ' — được làm việc trên tất cả các kênh dưới đây.'
            : ' — chỉ xem và xử lý hội thoại trên các kênh dưới đây. Cần thêm kênh, hãy liên hệ trưởng nhóm.'}
        </p>
      </div>
      {isLoading ? (
        <div className="flex items-center gap-2 py-6 text-[13px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Đang tải…
        </div>
      ) : !groups.length ? (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-[13px] text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Bạn chưa được phân kênh nào. Liên hệ trưởng nhóm để được giao kênh làm việc.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
          {groups.map((group) => (
            <section key={group.key}>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {group.label} · {group.pages.length}
              </div>
              {group.pages.map((page) => (
                <div key={page.pageId} className="flex items-center gap-2.5 py-1.5">
                  <PageAvatar page={page} />
                  <span className="truncate text-[13px] text-slate-800">{page.pageName || page.pageId}</span>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

export default function UserAccessPanel() {
  const { data: me, isLoading } = useCurrentUserProfile()
  if (isLoading || !me) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-[13px] text-slate-500 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải thông tin tài khoản…
      </div>
    )
  }
  return hasAnyPermission(me, ['account.view', 'account.assign_channels']) ? (
    <AccountsManager me={me} />
  ) : (
    <MyChannelsCard me={me} />
  )
}
