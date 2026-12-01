import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Search } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import { api } from '@/lib/api'
import { fetchOwnedContent } from '@/features/contentReview/contentReviewApi'
import { cn } from '@/lib/utils'

const CACHE_MS = 5 * 60 * 1000
const LATEST_SIZE = 5
const SEARCH_SIZE = 10

const listOf = (v) => {
  if (Array.isArray(v)) return v
  for (const key of ['content', 'items', 'data']) {
    if (Array.isArray(v?.[key])) return v[key]
  }
  if (v?.data) return listOf(v.data)
  return []
}

/** Ba kho tra cứu trên máy chủ: đề thi, bài đọc, bài nghe (đều hỗ trợ search + phân trang). */
const SOURCES = [
  {
    type: 'EXAM',
    path: '/admin/exams',
    category: 'Đề thi & Kiểm tra',
    suggestedType: 'QUIZ',
    titleOf: (x) => x.title || x.name || `Đề thi #${x.id}`,
  },
  {
    type: 'READING_PASSAGE',
    path: '/admin/reading-passages',
    category: 'Bài đọc hiểu',
    suggestedType: 'READING',
    titleOf: (x) => x.title || x.titleVi || x.titleEn || `Bài đọc #${x.id}`,
  },
  {
    type: 'LISTENING_LESSON',
    path: '/admin/listening-lessons',
    category: 'Bài luyện nghe',
    suggestedType: 'LISTENING',
    titleOf: (x) => x.title || x.titleVi || `Bài nghe #${x.id}`,
  },
]

const KEY_PREFIX = { EXAM: 'EXAM', READING_PASSAGE: 'READING', LISTENING_LESSON: 'LISTENING' }

export const materialLabel = (m) => `[${m.category}] ${m.title}`

function useDebounced(value, ms) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

/** Bài giảng của các khoá gắn với lớp (ít, tải một lần rồi lọc tại chỗ). */
export function useCourseLessons(courseIds, enabled) {
  return useQuery({
    queryKey: ['assign-materials', 'lessons', courseIds],
    enabled: enabled && courseIds.length > 0,
    staleTime: CACHE_MS,
    queryFn: async () => {
      const results = await Promise.allSettled(courseIds.map((courseId) => api.get('/admin/lessons', { params: { courseId } })))
      return results
        .filter((r) => r.status === 'fulfilled')
        .flatMap((r) => listOf(r.value))
        .map((l) => ({
          key: `LESSON_${l.id}`,
          id: l.id,
          title: l.titleVi || l.title || l.name || `Bài học #${l.id}`,
          category: 'Bài giảng khóa học',
          // Bài giảng khóa học luôn là HOMEWORK (mobile mở /lesson/:id)
          suggestedType: 'HOMEWORK',
        }))
    },
  })
}

/**
 * Chọn học liệu để giao bài: tìm trực tiếp trên máy chủ (chờ 300ms sau khi gõ), mỗi loại lấy vài kết quả khớp nhất;
 * chưa gõ thì hiện bài giảng của lớp và vài bài mới nhất. Kết quả được giữ 5 phút để mở lại không phải tải lại.
 */
function MaterialPicker({ isTeacher, selectedKey, onSelect, lessons, lessonsLoading }) {
  const [term, setTerm] = useState('')
  const search = useDebounced(term.trim(), 300)

  const ownedQuery = useQuery({
    queryKey: ['content-reviews', 'owned'],
    enabled: isTeacher,
    staleTime: CACHE_MS,
    queryFn: () => fetchOwnedContent().catch(() => ({})),
  })
  const owned = useMemo(() => {
    const data = ownedQuery.data || {}
    const set = new Set()
    SOURCES.forEach((s) => (Array.isArray(data[s.type]) ? data[s.type] : []).forEach((id) => set.add(`${KEY_PREFIX[s.type]}_${id}`)))
    return set
  }, [ownedQuery.data])

  const searchQuery = useQuery({
    queryKey: ['assign-materials', 'search', search],
    staleTime: CACHE_MS,
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const size = search ? SEARCH_SIZE : LATEST_SIZE
      const results = await Promise.allSettled(
        SOURCES.map((s) => api.get(s.path, { params: { search: search || undefined, page: 1, size } })),
      )
      return SOURCES.flatMap((s, i) =>
        results[i].status === 'fulfilled'
          ? listOf(results[i].value)
              .filter((x) => x?.id != null && !x.deletedAt && !x.isDeleted)
              .map((x) => ({
                key: `${KEY_PREFIX[s.type]}_${x.id}`,
                id: x.id,
                title: s.titleOf(x),
                category: s.category,
                suggestedType: s.suggestedType,
              }))
          : [],
      )
    },
  })

  const items = useMemo(() => {
    const q = search.toLowerCase()
    const lessonHits = (lessons || []).filter((l) => !q || l.title.toLowerCase().includes(q))
    const found = (searchQuery.data || []).map((m) => ({ ...m, mine: owned.has(m.key) }))
    // Học liệu của giáo viên lên đầu mỗi nhóm
    found.sort((a, b) => (a.category === b.category ? Number(b.mine) - Number(a.mine) : 0))
    return [...lessonHits, ...found]
  }, [lessons, searchQuery.data, owned, search])

  const groups = useMemo(() => {
    const map = new Map()
    items.forEach((m) => {
      if (!map.has(m.category)) map.set(m.category, [])
      map.get(m.category).push(m)
    })
    return [...map.entries()]
  }, [items])

  const loading = searchQuery.isFetching || lessonsLoading

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Tìm bài giảng, đề thi, bài đọc, bài nghe..."
          className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-9 text-sm text-ink outline-none focus:border-brand-500"
        />
        {loading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-ink-muted" />
        )}
      </div>

      <div className="max-h-60 overflow-y-auto rounded-lg border border-line bg-white">
        {groups.length === 0 ? (
          <p className="px-3 py-4 text-center text-sm text-ink-muted">
            {loading ? 'Đang tìm học liệu...' : 'Không tìm thấy học liệu phù hợp'}
          </p>
        ) : (
          groups.map(([category, list]) => (
            <div key={category}>
              <p className="sticky top-0 bg-canvas px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {category}
              </p>
              {list.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => onSelect(m)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-canvas cursor-pointer',
                    m.key === selectedKey ? 'bg-brand-200/30 text-navy-700 font-medium' : 'text-ink',
                  )}
                >
                  <span className="truncate">{m.title}</span>
                  {m.mine && <Badge tone="info">Của tôi</Badge>}
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default MaterialPicker
