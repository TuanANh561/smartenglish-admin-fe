import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import toast from 'react-hot-toast'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Modal from '@/components/ui/Modal'
import Textarea from '@/components/ui/Textarea'
import { SkeletonText } from '@/components/ui/Skeleton'
import { useAuthStore } from '@/store/authStore'
import { approveAIContent, fetchAIContentRecords, rejectAIContent } from '@/features/aiContent/aiContentService'
import { TYPE_LABELS, aiAuthor } from '@/features/aiContent/components/aiContentConstants'
import { PENDING_COUNT_KEY } from './usePendingReviewCount'

const AI_REVIEWS_KEY = ['ai-reviews']

const timeAgo = (value) => (value ? formatDistanceToNow(new Date(value), { addSuffix: true, locale: vi }) : '')

const answerIndex = (q) => {
  const letter = String(q?.correctAnswer ?? '').trim().toUpperCase()
  return letter ? letter.charCodeAt(0) - 'A'.charCodeAt(0) : -1
}

/** Danh sách câu hỏi AI soạn, đáp án đúng tô xanh. */
function QuestionList({ questions }) {
  if (questions.length === 0) return <p className="text-sm text-ink-muted">Nội dung này không có câu hỏi.</p>
  return (
    <ol className="flex flex-col gap-3">
      {questions.map((q, i) => {
        const correct = answerIndex(q)
        return (
          <li key={i} className="rounded-lg border border-line p-3 text-sm">
            <p className="font-medium text-ink">
              {i + 1}. {q.questionText || q.question}
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {(q.options || []).map((opt, idx) => (
                <span
                  key={idx}
                  className={
                    idx === correct
                      ? 'rounded-lg bg-[#DCFCE7] px-2.5 py-1.5 text-[#15803D]'
                      : 'rounded-lg bg-canvas px-2.5 py-1.5 text-ink'
                  }
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </span>
              ))}
            </div>
            {(q.explanationVi || q.explanation) && (
              <p className="mt-2 text-xs text-ink-muted">{q.explanationVi || q.explanation}</p>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function AiReviewsPanel() {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [openId, setOpenId] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')
  const query = useQuery({
    queryKey: AI_REVIEWS_KEY,
    queryFn: () => fetchAIContentRecords({ status: 'PENDING_REVIEW', size: 100 }),
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: AI_REVIEWS_KEY })
    queryClient.invalidateQueries({ queryKey: PENDING_COUNT_KEY })
  }
  const approve = useMutation({
    mutationFn: (id) => approveAIContent(id, user),
    onSuccess: () => {
      toast.success('Đã duyệt')
      refresh()
    },
    onError: (err) => toast.error(err?.message || 'Không duyệt được'),
  })
  const reject = useMutation({
    mutationFn: ({ id, text }) => rejectAIContent(id, text, user),
    onSuccess: () => {
      toast.success('Đã từ chối')
      setRejecting(null)
      setReason('')
      refresh()
    },
    onError: (err) => toast.error(err?.message || 'Không từ chối được'),
  })

  const items = (Array.isArray(query.data) ? query.data : []).filter((i) => i.status === 'PENDING_REVIEW')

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
          <EmptyState icon={Sparkles} title="Không có nội dung AI nào đang chờ duyệt" />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const open = openId === item.id
              const author = aiAuthor(item)
              return (
                <li key={item.id} className="flex flex-col gap-3 px-5 py-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-ink">{item.title}</p>
                        <Badge tone="info">{TYPE_LABELS[item.rawType] || 'Nội dung AI'}</Badge>
                        <Badge>Cấp {item.level}</Badge>
                      </div>
                      <p className="text-xs text-ink-muted">
                        {author ? `Giáo viên ${author}` : 'Quản trị viên'} · {item.questions.length} câu hỏi ·{' '}
                        {timeAgo(item.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={open ? ChevronUp : ChevronDown}
                        onClick={() => setOpenId(open ? null : item.id)}
                      >
                        {open ? 'Thu gọn' : 'Xem câu hỏi'}
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setRejecting(item.id)}>
                        Từ chối
                      </Button>
                      <Button
                        size="sm"
                        loading={approve.isPending && approve.variables === item.id}
                        onClick={() => approve.mutate(item.id)}
                      >
                        Duyệt
                      </Button>
                    </div>
                  </div>
                  {open && <QuestionList questions={item.questions} />}
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title="Từ chối nội dung AI">
        <div className="flex flex-col gap-4">
          <Textarea
            label="Lý do từ chối"
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Giáo viên sẽ thấy lý do này trong trang nội dung AI"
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

export default AiReviewsPanel
