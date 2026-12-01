import PendingDecisionBar from '@/features/contentReview/PendingDecisionBar'
import MaterialEmptyState, { emptyMode } from '@/features/contentReview/MaterialEmptyState'
import { isPendingNew, useOpenPendingFromQuery, usePendingRequests, withPending } from '@/features/contentReview/usePendingRequests'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Pagination from '@/components/ui/Pagination'
import MaterialImportModal from '@/components/ui/MaterialImportModal'
import { IMPORT_TEMPLATES } from '@/components/ui/materialImport'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { useTopbarStore } from '@/store/topbarStore'
import ReadingDetailDrawer from './components/ReadingDetailDrawer'
import ReadingToolbar from './components/ReadingToolbar'
import ReadingTableRow from './components/ReadingTableRow'
import {
  getReadingPassages,
  getReadingPassageById,
  getReadingTopics,
  getReadingTrashCount,
  deleteReadingPassage,
  restoreReadingPassage,
  permanentDeleteReadingPassage,
  togglePublishReadingPassage,
  duplicateReadingPassage,
  normalizePassage,
  createReadingPassage,
} from './readingApi'
import { useMyItems, useOwnership } from '@/features/contentReview/useOwnership'

const PAGE_SIZE = 8

// ── Main Page ──────────────────────────────────────────────────────────────
function ReadingPage() {
  const navigate  = useNavigate()
  const user      = useAuthStore((s) => s.user)

  // ── Data State ─────────────────────────────────────────────────────────────
  const [passages,    setPassages]    = useState([])
  const [topics,      setTopics]      = useState([])
  const [isLoading,   setIsLoading]   = useState(true)
  const [total,       setTotal]       = useState(0)
  const [totalPages,  setTotalPages]  = useState(1)
  const [trashCount,  setTrashCount]  = useState(0)

  // ── Filter State ───────────────────────────────────────────────────────────
  const [search,         setSearch]         = useState('')
  const [selectedTopic,  setSelectedTopic]  = useState('Tất cả chủ đề')
  const [selectedLevel,  setSelectedLevel]  = useState('Tất cả')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [page,           setPage]           = useState(1)
  const [trashView,      setTrashView]      = useState(false)

  // ── Modal / Drawer State ───────────────────────────────────────────────────
  const [activePassage,        setActivePassage]        = useState(null)
  const [importOpen, setImportOpen] = useState(false)
  const [deleteTarget,         setDeleteTarget]         = useState(null)
  const [permanentTarget,      setPermanentTarget]      = useState(null)
  const [isDeleting,           setIsDeleting]           = useState(false)

  const setCustomHeader = useTopbarStore((s) => s.setCustomHeader)
  const clearCustomHeader = useTopbarStore((s) => s.clearCustomHeader)

  useEffect(() => {
    if (activePassage) {
      setCustomHeader({
        onBack: () => setActivePassage(null),
        backText: 'Quay lại',
        title: activePassage.titleEn || activePassage.titleVi || 'Chi tiết bài đọc',
        subtitle: `Học liệu / Bài đọc hiểu / Cấp độ ${activePassage.cefrLevel || 'B1'}`,
      })
    } else {
      clearCustomHeader()
    }
    return () => clearCustomHeader()
  }, [activePassage, setCustomHeader, clearCustomHeader])

  // ── Refresh trash count ────────────────────────────────────────────────────
  const refreshTrashCount = useCallback(async () => {
    try {
      const count = await getReadingTrashCount()
      setTrashCount(count)
    } catch { /* silent */ }
  }, [])

  // ── Load topics ────────────────────────────────────────────────────────────
  useEffect(() => {
    getReadingTopics().then((t) => setTopics(t)).catch(() => {})
    refreshTrashCount()
  }, [refreshTrashCount])

  // ── Load passages (paginated) ──────────────────────────────────────────────
  const loadPassages = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await getReadingPassages({
        search:    search.trim() || undefined,
        topic:     selectedTopic !== 'Tất cả chủ đề' ? selectedTopic : undefined,
        cefrLevel: selectedLevel !== 'Tất cả' ? selectedLevel : undefined,
        status:    !trashView && selectedStatus !== 'all' ? selectedStatus : undefined,
        trash:     trashView,
        page,
        size:      PAGE_SIZE,
        sortBy:    'created_desc',
      })
      setPassages(res.items || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch (err) {
      toast.error('Không thể tải danh sách bài đọc')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [search, selectedTopic, selectedLevel, selectedStatus, page, trashView])

  useEffect(() => { loadPassages() }, [loadPassages])

  // Filter handlers
  const handleSearch       = (v) => { setSearch(v);        setPage(1) }
  const handleTopicChange  = (v) => { setSelectedTopic(v); setPage(1) }
  const handleLevelChange  = (v) => { setSelectedLevel(v); setPage(1) }
  const handleStatusChange = (v) => { setSelectedStatus(v); setPage(1) }

  const handleToggleTrash = (nextTrashView) => {
    setTrashView(nextTrashView)
    setPage(1)
    setSearch('')
  }

  const handleReload = () => {
    setSearch('')
    setSelectedTopic('Tất cả chủ đề')
    setSelectedLevel('Tất cả')
    setSelectedStatus('all')
    setPage(1)
    refreshTrashCount()
    loadPassages()
    toast.success('Đã làm mới danh sách bài đọc')
  }

  const own = useOwnership('READING_PASSAGE')
  const [ownerFilter, setOwnerFilter] = useState(own.defaultFilter)
  // Giáo viên chỉ sửa / xoá bài đọc do mình tạo; quản trị viên được thao tác mọi bài
  const canManage = (item) => Boolean(item) && own.canManage(item)
  const mineMode = own.isTeacher && ownerFilter === 'mine' && !trashView
  const mine = useMyItems('READING_PASSAGE', own.ownedIds, getReadingPassageById, {
    enabled: mineMode,
    search,
    fields: ['title', 'titleEn', 'titleVi', 'topic'],
  })
  const showPending = !trashView && ownerFilter !== 'system'
  const { requests: pendingRequests } = usePendingRequests('READING_PASSAGE', { enabled: !trashView })
  const rows = withPending(mineMode ? mine.items : own.applyFilter(passages, ownerFilter), pendingRequests, normalizePassage, {
    showNew: showPending && page === 1,
    search,
  })
  useOpenPendingFromQuery(rows, setActivePassage)
  const filtered = selectedTopic !== 'Tất cả chủ đề' || selectedLevel !== 'Tất cả' || selectedStatus !== 'all'

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleTogglePublish = async (item) => {
    const prevStatus = item.status || 'published'
    const nextStatus = prevStatus === 'published' ? 'draft' : 'published'

    setPassages((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, status: nextStatus } : p))
    )
    if (activePassage?.id === item.id) {
      setActivePassage((prev) => (prev ? { ...prev, status: nextStatus } : prev))
    }

    try {
      const updated = await togglePublishReadingPassage(item.id)
      const finalStatus = updated?.status || nextStatus
      if (finalStatus !== nextStatus) {
        setPassages((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, status: finalStatus } : p))
        )
      }
      toast.success(
        finalStatus === 'published'
          ? `Đã công khai bài đọc "${item.titleEn}"`
          : `Đã chuyển bài đọc "${item.titleEn}" về bản nháp`
      )
    } catch {
      setPassages((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: prevStatus } : p))
      )
      toast.error('Không thể đổi trạng thái bài đọc')
    }
  }

  const handleDuplicate = async (item) => {
    try {
      await duplicateReadingPassage(item.id, {
        authorName:  user?.displayName  || 'Admin',
        authorEmail: user?.email        || 'admin@smartenglish.vn',
      })
      toast.success(`Đã nhân bản bài đọc "${item.titleEn}"`)
      loadPassages()
      refreshTrashCount()
    } catch {
      toast.error('Không thể nhân bản bài đọc')
    }
  }

  // Xóa mềm vào thùng rác
  const handleDeleteClick = (e, item) => {
    e?.stopPropagation?.()
    if (!canManage(item)) {
      toast.error('Bạn không có quyền xóa bài đọc này!')
      return
    }
    setDeleteTarget(item)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deleteReadingPassage(deleteTarget.id)
      toast.success(`Đã chuyển bài đọc "${deleteTarget.titleEn}" vào thùng rác`)
      setDeleteTarget(null)
      loadPassages()
      refreshTrashCount()
    } catch {
      toast.error('Xóa bài đọc thất bại')
    } finally {
      setIsDeleting(false)
    }
  }

  // Khôi phục từ thùng rác
  const handleTrashRestore = async (item) => {
    try {
      await restoreReadingPassage(item.id)
      toast.success(`Đã khôi phục bài đọc "${item.titleEn}"`)
      loadPassages()
      refreshTrashCount()
    } catch {
      toast.error('Khôi phục thất bại')
    }
  }

  // Xóa vĩnh viễn
  const handleConfirmPermanentDelete = async () => {
    if (!permanentTarget) return
    setIsDeleting(true)
    try {
      await permanentDeleteReadingPassage(permanentTarget.id)
      toast.success(`Đã xóa vĩnh viễn bài đọc "${permanentTarget.titleEn}"`)
      setPermanentTarget(null)
      loadPassages()
      refreshTrashCount()
    } catch {
      toast.error('Xóa vĩnh viễn thất bại')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEditClick = (e, item) => {
    if (e?.stopPropagation) e.stopPropagation()
    const target = item?.id ? item : (e?.id ? e : null)
    const id = target?.id
    if (!id) return
    navigate(`/app/hoc-lieu/bai-doc/${id}/chinh-sua`)
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  const start = (page - 1) * PAGE_SIZE

  return (
    <div className="space-y-4">
      {activePassage ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <ReadingDetailDrawer
            passage={activePassage}
            onClose={() => setActivePassage(null)}
            canManage={!isPendingNew(activePassage) && canManage(activePassage)}
            onEditClick={handleEditClick}
            footer={
              activePassage.__pending ? (
                <PendingDecisionBar
                  request={activePassage.__pending}
                  onDone={() => {
                    setActivePassage(null)
                    loadPassages()
                  }}
                />
              ) : null
            }
          />
        </div>
      ) : (
        /* Table Card */
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          {/* Banner thông báo khi ở chế độ thùng rác */}
          {trashView && (
            <div className="flex items-center justify-between bg-amber-50/90 border-b border-amber-200 px-5 py-2.5 text-xs text-amber-800">
              <span className="flex items-center gap-1.5 font-medium">
                <Trash2 size={14} className="text-amber-600 shrink-0" />
                Bạn đang xem các bài đọc trong <strong>Thùng rác</strong> ({trashCount}). Bạn có thể khôi phục hoặc xóa hẳn bất kỳ lúc nào.
              </span>
            </div>
          )}

          {/* Toolbar */}
          <ReadingToolbar
            search={search}
            onSearchChange={handleSearch}
            selectedTopic={selectedTopic}
            onTopicChange={handleTopicChange}
            topics={topics}
            selectedLevel={selectedLevel}
            onLevelChange={handleLevelChange}
            selectedStatus={selectedStatus}
            onStatusChange={handleStatusChange}
            totalCount={total}
            trashView={trashView}
            onToggleTrash={handleToggleTrash}
            trashCount={trashCount}
            onOpenCreate={() => navigate('/app/hoc-lieu/bai-doc/tao-moi')}
            ownerFilter={own.isTeacher ? ownerFilter : null}
            onOwnerFilterChange={setOwnerFilter}
            onOpenPdfImport={() => setImportOpen(true)}
            onReload={handleReload}
          />

          {/* Table — no overflow-x-auto */}
          <div className="w-full">
            <table className="w-full text-left text-sm table-fixed">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/40 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 w-[36%] whitespace-nowrap">Bài đọc hiểu</th>
                  <th className="px-3 py-3 w-[11%] whitespace-nowrap">Chủ đề</th>
                  <th className="px-2 py-3 text-center w-[8%] whitespace-nowrap">Cấp độ</th>
                  <th className="px-3 py-3 text-center w-[11%] whitespace-nowrap">Trạng thái</th>
                  <th className="px-3 py-3 text-center w-[10%] whitespace-nowrap">Độ dài</th>
                  <th className="px-2 py-3 text-center w-[7%] whitespace-nowrap">Câu hỏi</th>
                  <th className="px-3 py-3 w-[8%] whitespace-nowrap">Ngày tạo</th>
                  <th className="px-4 py-3 text-right w-[9%] whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
            <tbody className="divide-y divide-slate-100">
              {(mineMode ? mine.isLoading : isLoading) ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <LoadingSpinner text="Đang tải danh sách bài đọc..." />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <MaterialEmptyState
                      label="bài đọc"
                      mode={emptyMode({ trash: trashView, search: search.trim(), filtered, mine: mineMode })}
                      onCreate={() => navigate('/app/hoc-lieu/bai-doc/tao-moi')}
                      onBack={() => handleToggleTrash(false)}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <ReadingTableRow
                    key={item.id}
                    item={item}
                    owner={own.isTeacher ? (own.isMine(item) ? 'mine' : 'other') : null}
                    isTrash={trashView}
                    canManage={canManage(item)}
                    onRowClick={setActivePassage}
                    onEditClick={handleEditClick}
                    onDeleteClick={handleDeleteClick}
                    onRestoreClick={handleTrashRestore}
                    onPermanentDeleteClick={(it) => setPermanentTarget(it)}
                    onTogglePublish={handleTogglePublish}
                    onDuplicate={handleDuplicate}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

          {/* Pagination */}
          {!mineMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5">
            <p className="text-xs text-slate-500">
              {total === 0
                ? 'Không có kết quả'
                : <>Hiển thị <strong>{start + 1}</strong>–<strong>{Math.min(start + PAGE_SIZE, total)}</strong> trong <strong>{total}</strong> bài đọc</>
              }
            </p>
            {totalPages > 1 && (
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            )}
          </div>
          )}
        </div>
      )}

      {/* Confirm Xóa mềm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Chuyển vào thùng rác"
        description={`Bài đọc "${deleteTarget?.titleEn}" sẽ được chuyển vào thùng rác. Bạn có thể khôi phục sau.`}
        confirmLabel={isDeleting ? 'Đang xóa...' : 'Chuyển vào thùng rác'}
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm Xóa vĩnh viễn */}
      <ConfirmDialog
        open={Boolean(permanentTarget)}
        title="Xóa vĩnh viễn bài đọc"
        description={`Bài đọc "${permanentTarget?.titleEn}" sẽ bị xóa vĩnh viễn và không thể khôi phục.`}
        confirmLabel={isDeleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleConfirmPermanentDelete}
        onCancel={() => setPermanentTarget(null)}
      />

      {/* Modal Import PDF */}
      <MaterialImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        template={IMPORT_TEMPLATES.reading}
        titleOf={(item) => item?.titleEn || item?.titleVi}
        toPayload={(item) => ({
          ...item,
          titleVi: item.titleVi || item.titleEn,
          status: 'draft',
          questions: (item.questions || []).map((q, idx) => ({
            id: idx + 1,
            questionText: q.question,
            options: q.options.map((opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`),
            correctAnswer: String.fromCharCode(65 + (q.correctIndex || 0)),
            explanationVi: q.explanation || '',
          })),
          authorName: user?.displayName || user?.fullName,
          authorEmail: user?.email,
        })}
        create={createReadingPassage}
        onDone={loadPassages}
      />

    </div>
  )
}

export default ReadingPage
