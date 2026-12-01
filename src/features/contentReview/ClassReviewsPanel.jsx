import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, CalendarDays, GraduationCap, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Modal from '@/components/ui/Modal'
import Textarea from '@/components/ui/Textarea'
import { SkeletonText } from '@/components/ui/Skeleton'
import { approveClassReview, fetchClassReviews, rejectClassReview } from './contentReviewApi'
import { PENDING_COUNT_KEY } from './usePendingReviewCount'
import { fetchCoursesApi } from '@/features/courses/courseApi'
import { getHydratedCoursesForClass } from '@/features/classes/utils/classCourseHelper'
import { formatDate } from '@/lib/utils'

const FIELD_LABEL = {
  name: 'Tên lớp',
  description: 'Mô tả',
  courseTitle: 'Khoá học',
  maxStudents: 'Sĩ số tối đa',
  cefrTarget: 'Trình độ mục tiêu',
  status: 'Trạng thái',
  startDate: 'Ngày bắt đầu',
  endDate: 'Ngày kết thúc',
}

const kindOf = (c) =>
  c.status === 'PENDING_APPROVAL'
    ? { label: 'Lớp mới', tone: 'info' }
    : c.pendingAction === 'DELETE'
      ? { label: 'Xoá lớp', tone: 'danger' }
      : { label: 'Sửa lớp', tone: 'warning' }

const show = (key, v) => {
  if (v === null || v === undefined || v === '') return 'Chưa có'
  if (key === 'startDate' || key === 'endDate') return formatDate(v)
  if (key === 'status') return STATUS_LABEL[v] ?? v
  return String(v)
}

const STATUS_LABEL = { ACTIVE: 'Đang mở', CLOSED: 'Đã đóng', ARCHIVED: 'Lưu trữ', DRAFT: 'Nháp' }

/** Thay đổi giáo viên đề nghị: mỗi dòng là một thông tin, bản hiện tại gạch ngang, bản mới đậm. */
function ChangeList({ current, changes }) {
  const rows = Object.entries(changes || {}).filter(
    ([key, value]) => FIELD_LABEL[key] && value !== null && value !== undefined && String(value) !== String(current[key] ?? ''),
  )
  if (rows.length === 0) return <p className="text-sm text-ink-muted">Không có thông tin nào khác bản hiện tại.</p>
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      {rows.map(([key, value]) => (
        <div key={key} className="grid gap-1 border-b border-line px-3 py-2 text-sm last:border-0 sm:grid-cols-[140px_1fr]">
          <span className="text-ink-muted">{FIELD_LABEL[key]}</span>
          <span>
            <span className="text-ink-muted line-through">{show(key, current[key])}</span>
            <span className="mx-2 text-ink-muted">→</span>
            <span className="font-medium text-navy-700">{show(key, value)}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/** Thông tin chính của lớp để quản trị viên quyết định duyệt. */
function ClassSummary({ c, courses }) {
  const linked = getHydratedCoursesForClass(c, courses)
  const dates = [c.startDate, c.endDate].filter(Boolean).map((d) => formatDate(d)).join(' – ')
  return (
    <div className="flex flex-col gap-2 text-sm text-ink">
      {c.description && <p className="whitespace-pre-wrap">{c.description}</p>}
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <Users size={14} strokeWidth={1.75} />
          {c.maxStudents ? `Tối đa ${c.maxStudents} học viên` : `${c.studentCount ?? 0} học viên`}
        </span>
        {c.cefrTarget && (
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap size={14} strokeWidth={1.75} />
            Mục tiêu {c.cefrTarget}
          </span>
        )}
        {dates && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={14} strokeWidth={1.75} />
            {dates}
          </span>
        )}
      </div>
      {linked.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <BookOpen size={14} strokeWidth={1.75} className="text-ink-muted" />
          {linked.map((course) => (
            <Badge key={course.id}>{course.title || course.titleVi}</Badge>
          ))}
        </div>
      )}
    </div>
  )
}

function ClassReviewsPanel() {
  const queryClient = useQueryClient()
  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')
  const query = useQuery({ queryKey: ['class-reviews'], queryFn: fetchClassReviews })
  const coursesQuery = useQuery({ queryKey: ['class-reviews', 'courses'], queryFn: () => fetchCoursesApi(), staleTime: 60000 })
  const courses = Array.isArray(coursesQuery.data) ? coursesQuery.data : []

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['class-reviews'] })
    queryClient.invalidateQueries({ queryKey: PENDING_COUNT_KEY })
  }
  const approve = useMutation({
    mutationFn: (id) => approveClassReview(id),
    onSuccess: () => {
      toast.success('Đã duyệt')
      refresh()
    },
    onError: (err) => toast.error(err?.message || 'Không duyệt được'),
  })
  const reject = useMutation({
    mutationFn: ({ id, text }) => rejectClassReview(id, text),
    onSuccess: () => {
      toast.success('Đã từ chối')
      setRejecting(null)
      setReason('')
      refresh()
    },
    onError: (err) => toast.error(err?.message || 'Không từ chối được'),
  })

  const items = Array.isArray(query.data) ? query.data : []

  return (
    <>
      <Card className="p-0">
        {query.isLoading ? (
          <div className="p-5">
            <SkeletonText lines={5} />
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={query.refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon={GraduationCap} title="Không có lớp học nào đang chờ duyệt" />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((c) => {
              const kind = kindOf(c)
              return (
                <li key={c.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink">{c.name}</p>
                      <Badge tone={kind.tone}>{kind.label}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">Giáo viên {c.teacherName || 'chưa rõ tên'}</p>
                    {c.pendingAction === 'UPDATE' && c.status !== 'PENDING_APPROVAL' ? (
                      <ChangeList current={c} changes={c.requestedChanges} />
                    ) : (
                      <ClassSummary c={c} courses={courses} />
                    )}
                    {c.pendingAction === 'DELETE' && (
                      <p className="rounded-lg bg-[#FEE2E2] px-3 py-2 text-sm text-[#B91C1C]">
                        Lớp đang có {c.studentCount ?? 0} học viên. Sau khi duyệt, lớp sẽ bị xoá.
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="danger" onClick={() => setRejecting(c.id)}>
                      Từ chối
                    </Button>
                    <Button
                      size="sm"
                      loading={approve.isPending && approve.variables === c.id}
                      onClick={() => approve.mutate(c.id)}
                    >
                      Duyệt
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title="Từ chối yêu cầu lớp học">
        <div className="flex flex-col gap-4">
          <Textarea
            label="Lý do từ chối"
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Giáo viên sẽ thấy lý do này trong trang lớp học"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(null)}>
              Đóng
            </Button>
            <Button
              variant="danger"
              disabled={!reason.trim()}
              loading={reject.isPending}
              onClick={() => reject.mutate({ id: rejecting, text: reason.trim() })}
            >
              Từ chối
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export default ClassReviewsPanel
