import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2, BookOpen, Crown, Sparkles, ShieldAlert, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'
import Pagination from '@/components/ui/Pagination'
import Select from '@/components/ui/Select'
import { CLASS_STATUS, LEVEL_COLOR, formatTeacherName } from '../classConstants'

const STATUS_TONE = {
  success: { bg: '#DCFCE7', text: '#15803D' },
  warning: { bg: '#FEF3C7', text: '#A16207' },
  danger: { bg: '#FEE2E2', text: '#B91C1C' },
  neutral: { bg: '#f1f5f9', text: '#475569' },
}
import { http } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import {
  createClass,
  deleteClass,
  deleteClassPermanently,
  getTeacherClasses,
  getTrashedClasses,
  restoreClass,
  updateClass,
  getTeacherQuotaStatus,
} from '../classApi'
import { getClassCourseIds } from '../classCourseHelper'
import ClassFormModal from './ClassFormModal'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import ConfirmDialog from '@/components/ui/ConfirmDialog'

const STATUS_FILTERS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang diễn ra' },
  { value: 'UPCOMING', label: 'Sắp diễn ra' },
  { value: 'ENDED', label: 'Đã kết thúc' },
]
const TEACHER_STATUS_FILTERS = [
  ...STATUS_FILTERS,
  { value: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { value: 'REJECTED', label: 'Bị từ chối' },
]
// Lọc tại trình duyệt: lớp chờ duyệt / bị từ chối không phải trạng thái hoạt động của lớp
const CLIENT_FILTERS = new Set(['PENDING_APPROVAL', 'REJECTED'])

const PAGE_SIZE = 10

export default function ClassListView({ onViewClass }) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [classes, setClasses] = useState([])
  const [userMap, setUserMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const userRole = (user?.role || '').toLowerCase()
  const isAdmin = userRole === 'admin' || userRole === 'role_admin'

  // Tải danh bạ người dùng để hiển thị chính xác tên giảng viên
  useEffect(() => {
    let isMounted = true
    const fetchUsers = async () => {
      try {
        const res = await http.get('/admin/users?size=100')
        const items =
          res?.items ||
          res?.data?.items ||
          res?.data?.data?.items ||
          res?.content ||
          res?.data?.content ||
          (Array.isArray(res?.data) ? res?.data : Array.isArray(res) ? res : [])
        if (isMounted && Array.isArray(items)) {
          const map = {}
          items.forEach((u) => {
            const name = u.displayName || u.fullName || u.username || u.email
            if (u.id && name) {
              map[u.id] = name
            }
          })
          setUserMap(map)
        }
      } catch (err) {
        console.warn('Không thể tải danh sách người dùng để hiển thị tên giảng viên:', err)
      }
    }
    fetchUsers()
    return () => {
      isMounted = false
    }
  }, [])

  // Quota states
  const [quota, setQuota] = useState(null)
  const [upgradeModal, setUpgradeModal] = useState({ open: false, message: '' })

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingClass, setEditingClass] = useState(null)

  // Thùng rác: lớp đã xoá vẫn giữ học viên, bài tập cho tới khi xoá vĩnh viễn
  const [trashMode, setTrashMode] = useState(false)
  const [trashClasses, setTrashClasses] = useState([])
  const [trashLoading, setTrashLoading] = useState(false)
  // { action: 'trash' | 'restore' | 'purge', cls }
  const [confirm, setConfirm] = useState(null)
  const [processing, setProcessing] = useState(false)

  const loadQuota = async () => {
    // Admin quản lý toàn hệ thống, không áp dụng quota và không bao giờ yêu cầu nâng cấp gói
    if (isAdmin) {
      setQuota(null)
      return
    }
    try {
      const res = await getTeacherQuotaStatus()
      if (res) {
        setQuota(res)
      }
    } catch (err) {
      console.warn('Lỗi tải quota giáo viên:', err)
    }
  }

  const loadClasses = async () => {
    setLoading(true)
    try {
      // Nếu là giáo viên, backend tự lọc theo JWT. Admin thì lấy tất cả lớp học trong hệ thống.
      const data = await getTeacherClasses({
        status: CLIENT_FILTERS.has(statusFilter) ? undefined : statusFilter || undefined,
        search: search.trim() || undefined,
      })
      setClasses(Array.isArray(data) ? data : [])
    } catch (err) {
      console.warn('Lỗi khi tải danh sách lớp học từ API:', err)
      setClasses([])
    } finally {
      setLoading(false)
    }
  }

  const loadTrash = async () => {
    setTrashLoading(true)
    try {
      const data = await getTrashedClasses()
      setTrashClasses(Array.isArray(data) ? data : [])
    } catch (err) {
      console.warn('Lỗi khi tải thùng rác lớp học:', err)
      setTrashClasses([])
    } finally {
      setTrashLoading(false)
    }
  }

  useEffect(() => {
    loadClasses()
    loadQuota()
  }, [user?.id, user?.role, statusFilter])

  useEffect(() => {
    loadTrash()
  }, [user?.id, user?.role])

  const toggleTrashMode = () => {
    setTrashMode((v) => !v)
    setPage(1)
  }

  // Debounced or direct search on Enter / button
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      setPage(1)
      loadClasses()
    }
  }

  const handleOpenCreate = () => {
    if (!isAdmin && quota && !quota.canCreateMoreClasses) {
      setUpgradeModal({
        open: true,
        message: `Bạn đã sử dụng tối đa ${quota.activeClasses}/${quota.maxClasses} lớp học của ${quota.planName}. Vui lòng nâng cấp gói Giáo viên để mở thêm lớp mới!`
      })
      return
    }
    setEditingClass(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (cls, e) => {
    e.stopPropagation()
    setEditingClass(cls)
    setIsModalOpen(true)
  }

  const askConfirm = (action, cls, e) => {
    e?.stopPropagation()
    setConfirm({ action, cls })
  }

  const handleConfirm = async () => {
    if (!confirm) return
    const { action, cls } = confirm
    setProcessing(true)
    try {
      if (action === 'trash') {
        const res = await deleteClass(cls.id)
        toast.success(res?.pendingReview ? 'Đã gửi yêu cầu xoá lớp, chờ quản trị viên duyệt' : 'Đã chuyển lớp học vào thùng rác')
      } else if (action === 'restore') {
        await restoreClass(cls.id)
        toast.success('Đã khôi phục lớp học')
      } else {
        await deleteClassPermanently(cls.id)
        toast.success('Đã xoá vĩnh viễn lớp học')
      }
      setConfirm(null)
      await Promise.all([loadClasses(), loadTrash(), loadQuota()])
    } catch (err) {
      toast.error(err?.message || 'Không thể thực hiện thao tác này')
    } finally {
      setProcessing(false)
    }
  }

  const CONFIRM_TEXT = {
    trash: {
      title: 'Chuyển lớp học vào thùng rác',
      description: (name) => `Lớp "${name}" sẽ được chuyển vào thùng rác. Học viên và bài tập của lớp vẫn được giữ, bạn có thể khôi phục lại bất kỳ lúc nào.`,
      confirmLabel: 'Chuyển vào thùng rác',
      variant: 'danger',
    },
    restore: {
      title: 'Khôi phục lớp học',
      description: (name) => `Khôi phục lớp "${name}" về danh sách lớp đang quản lý?`,
      confirmLabel: 'Khôi phục',
      variant: 'primary',
    },
    purge: {
      title: 'Xoá vĩnh viễn lớp học',
      description: (name) => `Lớp "${name}" cùng toàn bộ học viên, bài tập và bài nộp sẽ bị xoá hẳn. Thao tác này không thể hoàn tác.`,
      confirmLabel: 'Xoá vĩnh viễn',
      variant: 'danger',
    },
  }
  const confirmText = confirm ? CONFIRM_TEXT[confirm.action] : null

  const handleFormSubmit = async (payload) => {
    try {
      if (editingClass) {
        await updateClass(editingClass.id, payload)
      } else {
        await createClass(payload)
      }
      setIsModalOpen(false)
      await loadClasses()
      await loadQuota()
    } catch (err) {
      const errMsg = err?.message || err?.error || 'Đã có lỗi xảy ra khi lưu lớp học'
      if (errMsg.includes('gói') || errMsg.includes('hạn mức') || errMsg.includes('PREMIUM_LIMIT_EXCEEDED') || err?.status === 402 || err?.status === 403) {
        setUpgradeModal({ open: true, message: errMsg })
      } else {
        toast.error(errMsg)
      }
    }
  }

  // Client-side pagination
  const rejectedCount = classes.filter((c) => c.status === 'REJECTED').length
  const isLoading = trashMode ? trashLoading : loading
  const filtered = (trashMode ? trashClasses : classes).filter((c) => {
    if (trashMode) {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (c.name || '').toLowerCase().includes(q) || (c.joinCode || '').toLowerCase().includes(q)
    }
    // Lớp bị từ chối chưa từng hoạt động: admin không cần thấy, giáo viên xem riêng ở bộ lọc "Bị từ chối"
    if (c.status === 'REJECTED' && (isAdmin || statusFilter !== 'REJECTED')) return false
    if (statusFilter === 'REJECTED' && c.status !== 'REJECTED') return false
    if (statusFilter === 'PENDING_APPROVAL' && c.status !== 'PENDING_APPROVAL' && !c.pendingAction) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const name = (c.name || '').toLowerCase()
    const code = (c.code || c.joinCode || '').toLowerCase()
    const teacher = (formatTeacherName(c.teacherName, c.teacherId, userMap) || '').toLowerCase()
    return name.includes(q) || code.includes(q) || teacher.includes(q)
  })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="space-y-4">
      {!isAdmin && rejectedCount > 0 && statusFilter !== 'REJECTED' && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FEE2E2] px-4 py-2.5 text-sm text-[#B91C1C]">
          <span>{rejectedCount} lớp bị từ chối, sửa lại để gửi duyệt lần nữa</span>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('REJECTED')
              setPage(1)
            }}
            className="cursor-pointer font-medium hover:underline"
          >
            Xem
          </button>
        </div>
      )}

      {/* Teacher Quota & Premium Banner — chỉ hiện với giáo viên, tuyệt đối KHÔNG hiện với admin */}
      {!isAdmin && quota && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600/10 text-brand-600 shadow-inner">
                <Crown size={24} className="text-brand-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-200/30 px-2.5 py-0.5 rounded-full border border-brand-200/30">
                    {quota.planName || 'Gói Khởi Đầu (Starter)'}
                  </span>
                  {quota.isPremium ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                      <Sparkles size={12} /> Premium
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-500">Gói Tiêu Chuẩn</span>
                  )}
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900">
                  Hạn mức quản lý lớp học của bạn
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              {/* Classes progress */}
              <div className="min-w-[150px]">
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Lớp học đã mở</span>
                  <span className="font-bold text-slate-900">
                    {quota.activeClasses} / {quota.maxClasses}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      quota.activeClasses >= quota.maxClasses
                        ? 'bg-rose-500'
                        : quota.activeClasses >= quota.maxClasses * 0.7
                        ? 'bg-amber-500'
                        : 'bg-brand-600'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((quota.activeClasses / (quota.maxClasses || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Sĩ số tối đa */}
              <div className="border-l border-slate-200/80 pl-4">
                <div className="text-xs font-medium text-slate-500">Sĩ số tối đa / lớp</div>
                <div className="text-sm font-bold text-slate-900">
                  {quota.maxStudentsPerClass} học viên
                </div>
              </div>

              {/* AI Quota */}
              <div className="border-l border-slate-200/80 pl-4">
                <div className="text-xs font-medium text-slate-500">AI Quota / tháng</div>
                <div className="text-sm font-bold text-slate-900">
                  {quota.aiQuotaMonthly} lượt
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => navigate('/app/goi-dich-vu')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 hover:bg-navy-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer shrink-0"
              >
                <Sparkles size={14} />
                <span>Nâng cấp gói</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {!quota.canCreateMoreClasses && (
            <div className="mt-3.5 flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 border border-amber-200/60">
              <ShieldAlert size={15} className="shrink-0 text-amber-600" />
              <span>
                Bạn đã sử dụng hết hạn mức <strong>{quota.maxClasses} lớp</strong> của gói hiện tại. Vui lòng nâng cấp gói Pro hoặc Advanced để mở thêm lớp mới.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        {trashMode && (
          <div className="flex items-center gap-1.5 bg-amber-50/90 border-b border-amber-200 px-6 py-2.5 text-xs font-medium text-amber-800">
            <Trash2 size={14} className="text-amber-600 shrink-0" />
            <span>
              Bạn đang xem các lớp học trong <strong>Thùng rác</strong> ({trashClasses.length}). Bạn có thể khôi phục hoặc xoá vĩnh viễn bất kỳ lúc nào.
            </span>
          </div>
        )}

        {/* Toolbar & Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3 flex-1">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
                            placeholder={trashMode ? 'Tìm kiếm trong thùng rác...' : 'Tìm kiếm tên lớp, mã lớp (nhấn Enter)...'}
              className="w-full max-w-sm text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {!trashMode && (
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              size="sm"
              containerClassName="w-36 shrink-0"
              options={isAdmin ? STATUS_FILTERS : TEACHER_STATUS_FILTERS}
            />
            )}

            {/* Nút nâng cấp — chỉ hiện với giáo viên khi đã hết quota */}
            {!trashMode && !isAdmin && quota && !quota.canCreateMoreClasses && (
              <button
                type="button"
                onClick={() => navigate('/app/goi-dich-vu')}
                className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800 transition-colors cursor-pointer shadow-2xs"
              >
                <Sparkles size={14} className="text-amber-600" />
                <span>Nâng cấp thêm lớp</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (trashMode) {
                  loadTrash()
                } else {
                  loadClasses()
                  loadQuota()
                }
              }}
              disabled={isLoading}
              title="Làm mới"
              aria-label="Làm mới danh sách lớp"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw size={15} className={cn(isLoading && 'animate-spin')} />
            </button>

            <button
              type="button"
              onClick={toggleTrashMode}
              className={cn(
                'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors shadow-2xs cursor-pointer',
                trashMode
                  ? 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200',
              )}
              title={trashMode ? 'Quay lại danh sách lớp học' : `Thùng rác (${trashClasses.length})`}
              aria-label={trashMode ? 'Quay lại danh sách lớp học' : `Thùng rác (${trashClasses.length})`}
            >
              {trashMode ? (
                <ArrowLeft size={16} />
              ) : (
                <>
                  <Trash2 size={16} />
                  {trashClasses.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs">
                      {trashClasses.length}
                    </span>
                  )}
                </>
              )}
            </button>

            {!trashMode && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="flex items-center gap-2 rounded-xl bg-navy-800 hover:bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Plus size={15} />
              <span>Tạo lớp học</span>
            </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm table-fixed">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/40 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className={`px-3 py-3 ${isAdmin ? 'w-[22%]' : 'w-[29%]'} whitespace-nowrap`}>TÊN LỚP</th>
                {isAdmin && (
                  <th className="px-2.5 py-3 w-[13%] whitespace-nowrap">GIẢNG VIÊN</th>
                )}
                <th className={`px-2.5 py-3 ${isAdmin ? 'w-[20%]' : 'w-[24%]'} whitespace-nowrap`}>GIÁO TRÌNH</th>
                <th className={`px-2 py-3 ${isAdmin ? 'w-[8%]' : 'w-[9%]'} whitespace-nowrap`}>MÃ LỚP</th>
                <th className={`px-2 py-3 text-center ${isAdmin ? 'w-[7%]' : 'w-[8%]'} whitespace-nowrap`}>HỌC VIÊN</th>
                <th className={`px-2 py-3 text-center ${isAdmin ? 'w-[6%]' : 'w-[6%]'} whitespace-nowrap`}>BÀI TẬP</th>
                <th className="px-2 py-3 w-[12%] whitespace-nowrap">{trashMode ? 'NGÀY XOÁ' : 'TRẠNG THÁI'}</th>
                <th className="px-3 py-3 text-right w-[12%] whitespace-nowrap">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="py-8 text-center">
                    <LoadingSpinner text="Đang tải danh sách lớp học..." />
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="py-12 text-center text-sm text-slate-400">
                    {trashMode ? 'Thùng rác trống' : 'Không tìm thấy lớp học nào phù hợp'}
                  </td>
                </tr>
              ) : (
                paged.map((cls) => {
                  const statusKey = cls.pendingAction ? 'PENDING_APPROVAL' : cls.status || 'ACTIVE'
                  const statusMeta = CLASS_STATUS[statusKey] || CLASS_STATUS[String(statusKey).toLowerCase()] || CLASS_STATUS.active
                  const levelKey = cls.cefrTarget || cls.level || 'B1'
                  const levelStyle = LEVEL_COLOR[levelKey] ?? LEVEL_COLOR.B1

                  return (
                    <tr
                      key={cls.id}
                      onClick={() => !trashMode && onViewClass(cls)}
                      className={cn('group transition-colors hover:bg-slate-50/50', !trashMode && 'cursor-pointer')}
                    >
                      {/* Tên lớp */}
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold shadow-2xs"
                            style={{ backgroundColor: levelStyle.bg, color: levelStyle.text }}
                          >
                            {levelKey}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-slate-900 text-sm tracking-tight truncate block" title={cls.name}>
                              {cls.name}
                            </span>
                            {cls.status === 'REJECTED' && cls.reviewNote ? (
                              <span className="mt-0.5 block truncate text-xs text-[#B91C1C]" title={cls.reviewNote}>
                                Lý do: {cls.reviewNote}
                              </span>
                            ) : cls.description && (
                              <span className="text-xs text-slate-400 truncate block mt-0.5" title={cls.description}>
                                {cls.description}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Giảng viên (chỉ admin) */}
                      {isAdmin && (
                        <td className="px-2.5 py-3">
                          <div className="flex flex-col min-w-0">
                            <span
                              className="text-sm font-semibold text-slate-800 truncate"
                              title={formatTeacherName(cls.teacherName, cls.teacherId, userMap)}
                            >
                              {formatTeacherName(cls.teacherName, cls.teacherId, userMap)}
                            </span>
                            {cls.teacherId && (
                              <span className="text-xs text-slate-400 mt-0.5 whitespace-nowrap">ID: {cls.teacherId}</span>
                            )}
                          </div>
                        </td>
                      )}

                      {/* Giáo trình khóa học */}
                      <td className="px-2.5 py-3">
                        {(() => {
                          const courseIds = getClassCourseIds(cls)
                          if (courseIds.length > 1) {
                            return (
                              <div
                                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-200/30 border border-brand-200/80 px-2 py-1 text-xs font-semibold text-brand-600 max-w-full min-w-0 shadow-2xs"
                                title={`${courseIds.length} khóa học giáo trình áp dụng cho lớp`}
                              >
                                <BookOpen size={13} className="shrink-0 text-brand-600" />
                                <span className="truncate">{courseIds.length} khóa học</span>
                              </div>
                            )
                          }
                          if (cls.courseTitle || cls.courseId || courseIds.length === 1) {
                            return (
                              <div className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50/70 border border-brand-100 px-2 py-1 text-xs font-medium text-brand-700 max-w-full min-w-0">
                                <BookOpen size={13} className="shrink-0 text-brand-600" />
                                <span className="truncate" title={cls.courseTitle || `Khóa #${courseIds[0] || cls.courseId}`}>
                                  {cls.courseTitle || `Khóa #${courseIds[0] || cls.courseId}`}
                                </span>
                              </div>
                            )
                          }
                          return <span className="text-xs text-slate-400 italic whitespace-nowrap">Lớp tự do</span>
                        })()}
                      </td>

                      {/* Mã lớp */}
                      <td className="px-2 py-3 font-mono text-xs font-semibold text-brand-600 whitespace-nowrap">
                        {cls.joinCode || cls.code || 'CHƯA CÓ'}
                      </td>

                      {/* Số học viên */}
                      <td className="px-2 py-3 text-center font-bold text-slate-800 text-sm whitespace-nowrap">
                        {cls.studentCount ?? 0}
                        {cls.maxStudents && (
                          <span className="text-slate-400 text-xs font-normal">
                            {' '}/ {cls.maxStudents}
                          </span>
                        )}
                      </td>

                      {/* Số bài tập */}
                      <td className="px-2 py-3 text-center text-sm font-medium text-slate-600 whitespace-nowrap">
                        {cls.assignmentCount ?? 0}
                      </td>

                      {/* Trạng thái */}
                      <td className="px-2 py-3 whitespace-nowrap">
                        {trashMode ? (
                          <span className="text-xs text-slate-500">
                            {cls.deletedAt ? new Date(cls.deletedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                          </span>
                        ) : (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: STATUS_TONE[statusMeta.tone]?.bg ?? '#f1f5f9',
                            color: STATUS_TONE[statusMeta.tone]?.text ?? '#475569',
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: statusMeta.dot }}
                          />
                          <span className="whitespace-nowrap">{statusMeta.label}</span>
                        </span>
                        )}
                      </td>

                      {/* Thao tác */}
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        {trashMode ? (
                        <div className="flex items-center justify-end gap-1.5 text-slate-400">
                          <button
                            type="button"
                            onClick={(e) => askConfirm('restore', cls, e)}
                            className="rounded-lg p-1.5 hover:bg-brand-50 hover:text-brand-600 transition-colors cursor-pointer shrink-0"
                            title="Khôi phục"
                            aria-label="Khôi phục lớp học"
                          >
                            <RotateCcw size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => askConfirm('purge', cls, e)}
                            className="rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                            title="Xoá vĩnh viễn"
                            aria-label="Xoá vĩnh viễn lớp học"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        ) : (
                        <div className="flex items-center justify-end gap-1.5 text-slate-400">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onViewClass(cls)
                            }}
                            className="rounded-lg p-1.5 hover:bg-brand-50 hover:text-brand-600 transition-colors cursor-pointer shrink-0"
                            title="Xem chi tiết"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleOpenEdit(cls, e)}
                            className="rounded-lg p-1.5 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
                            title="Chỉnh sửa"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => askConfirm('trash', cls, e)}
                            className="rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                            title="Chuyển vào thùng rác"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
            <p className="text-sm text-slate-500">
              Hiển thị{' '}
              <strong>
                {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}
              </strong>
              -<strong>{Math.min(page * PAGE_SIZE, filtered.length)}</strong> trong tổng số{' '}
              <strong>{filtered.length}</strong> lớp học
            </p>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => !processing && setConfirm(null)}
        onConfirm={handleConfirm}
        title={confirmText?.title}
        description={confirmText && confirm ? confirmText.description(confirm.cls.name) : ''}
        confirmLabel={confirmText?.confirmLabel}
        variant={confirmText?.variant}
        loading={processing}
      />

      {/* Create / Edit Modal */}
      <ClassFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={editingClass}
        onSubmit={handleFormSubmit}
        quota={quota}
      />

      {/* Upgrade Prompt Modal */}
      {upgradeModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mb-4">
              <Crown size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Yêu cầu nâng cấp gói Giáo Viên</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {upgradeModal.message}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setUpgradeModal({ open: false, message: '' })}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={() => {
                  setUpgradeModal({ open: false, message: '' })
                  navigate('/app/goi-dich-vu')
                }}
                className="flex items-center gap-1.5 rounded-xl bg-navy-700 hover:bg-navy-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
              >
                <Sparkles size={14} />
                <span>Xem các gói Premium</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
