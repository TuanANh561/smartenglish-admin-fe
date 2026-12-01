import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import { Pencil } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorState from '@/components/ui/ErrorState'
import { SkeletonText } from '@/components/ui/Skeleton'
import { useAuthStore } from '@/store/authStore'
import { useTopbarStore } from '@/store/topbarStore'
import { fetchContentReviewDetail } from './contentReviewApi'
import PendingDecisionBar from './PendingDecisionBar'
import MaterialDetailView, { reviewItemOf } from './MaterialDetailView'
import ReviewPreview, { useReviewCurrent } from './ReviewPreview'
import { ACTION_META, RESOURCE_LABEL, STATUS_META, isResubmitted, resubmitRoute } from './reviewLabels'

const timeAgo = (value) => {
  try {
    return value ? formatDistanceToNow(new Date(value), { addSuffix: true, locale: vi }) : ''
  } catch {
    return ''
  }
}

/** Trang chi tiết một yêu cầu duyệt: nội dung học liệu như khi xem bài, kèm quyết định duyệt. */
function ReviewDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const role = String(useAuthStore((s) => s.user?.role) || '').toLowerCase()
  const isAdmin = role === 'admin' || role === 'super_admin'
  const setCustomHeader = useTopbarStore((s) => s.setCustomHeader)
  const clearCustomHeader = useTopbarStore((s) => s.clearCustomHeader)

  const query = useQuery({
    queryKey: ['content-reviews', 'detail', Number(id)],
    queryFn: () => fetchContentReviewDetail(id),
  })
  const detail = query.data
  const { current } = useReviewCurrent(detail)
  const item = detail ? reviewItemOf(detail, current) : null
  const back = () => navigate('/app/duyet-noi-dung')
  const payload = detail?.payload && typeof detail.payload === 'object' && !Array.isArray(detail.payload) ? detail.payload : null
  const title = Array.isArray(detail?.payload)
    ? `Nhập ${detail.payload.length} ${String(RESOURCE_LABEL[detail.resourceType] ?? 'mục').toLowerCase()}`
    : payload?.title || payload?.titleEn || payload?.titleVi || payload?.word || detail?.title

  useEffect(() => {
    setCustomHeader({
      onBack: () => navigate('/app/duyet-noi-dung'),
      backText: 'Quay lại',
      title: title || 'Chi tiết yêu cầu',
      subtitle: detail
        ? `${RESOURCE_LABEL[detail.resourceType] ?? 'Học liệu'} · ${(ACTION_META[detail.action] ?? {}).label ?? ''}`
        : '',
    })
    return () => clearCustomHeader()
  }, [detail, title, navigate, setCustomHeader, clearCustomHeader])

  if (query.isLoading) {
    return (
      <div className="p-6">
        <Card>
          <SkeletonText lines={10} />
        </Card>
      </div>
    )
  }
  if (query.isError || !detail) {
    return (
      <div className="p-6">
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      </div>
    )
  }

  const action = ACTION_META[detail.action] ?? { label: detail.action, tone: 'neutral' }
  const status = STATUS_META[detail.status] ?? { label: detail.status, tone: 'neutral' }
  const resubmitted = isResubmitted(detail)
  const editRoute = role === 'teacher' ? resubmitRoute(detail) : null

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 p-6">
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{RESOURCE_LABEL[detail.resourceType] ?? detail.resourceType}</Badge>
          <Badge tone={action.tone}>{action.label}</Badge>
          <Badge tone={status.tone}>{status.label}</Badge>
          {resubmitted && <Badge tone="warning">Gửi lại lần {detail.revision}</Badge>}
          <span className="text-sm text-ink-muted">
            {isAdmin ? `${detail.requestedByEmail || 'Giáo viên'} · ` : ''}gửi {timeAgo(detail.createdAt)}
            {resubmitted ? ` · gửi lại ${timeAgo(detail.updatedAt)}` : detail.revision > 1 ? ` · sửa lần ${detail.revision}` : ''}
          </span>
          {editRoute && (
            <Button size="sm" icon={Pencil} className="ml-auto" onClick={() => navigate(editRoute)}>
              Sửa và gửi lại
            </Button>
          )}
        </div>
        {detail.reviewNote && (
          <div
            className={
              detail.status === 'REJECTED'
                ? 'rounded-lg bg-[#FEE2E2] px-3 py-2 text-sm text-[#B91C1C]'
                : resubmitted
                  ? 'rounded-lg bg-[#FEF3C7] px-3 py-2 text-sm text-[#A16207]'
                  : 'rounded-lg bg-canvas px-3 py-2 text-sm text-ink'
            }
          >
            {detail.status === 'REJECTED'
              ? 'Lý do từ chối: '
              : resubmitted
                ? 'Lần trước bị từ chối vì: '
                : 'Ghi chú: '}
            {detail.reviewNote}
          </div>
        )}
      </Card>

      {item ? (
        <div className="overflow-hidden rounded-xl border border-line bg-white p-5">
          <MaterialDetailView
            resourceType={detail.resourceType}
            item={item}
            footer={
              detail.status === 'PENDING' ? (
                <div className="mt-6">
                  <PendingDecisionBar request={detail} onDone={back} showChangesToggle={detail.action === 'UPDATE'} />
                </div>
              ) : null
            }
          />
        </div>
      ) : (
        <Card>
          <ReviewPreview detail={detail} />
          {detail.status === 'PENDING' && (
            <div className="mt-6">
              <PendingDecisionBar request={detail} onDone={back} showChangesToggle={false} />
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

export default ReviewDetailPage
