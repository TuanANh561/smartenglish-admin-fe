import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import { SkeletonText } from '@/components/ui/Skeleton'
import { http } from '@/lib/api'
import { cn } from '@/lib/utils'

const isEmpty = (v) =>
  v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) ||
  (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0)

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

const first = (obj, keys) => keys.map((k) => obj?.[k]).find((v) => !isEmpty(v))

/** Nội dung soạn bằng trình soạn thảo có thể là HTML: chỉ lấy phần chữ để đọc. */
const plain = (v) =>
  String(v)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const TITLE_KEYS = ['title', 'titleEn', 'name', 'word', 'ipaSymbol', 'symbol']
const SUBTITLE_KEYS = ['titleVi', 'vietnameseMeaning', 'pronunciation']

/** Thông tin ngắn hiển thị thành nhãn dưới tiêu đề. */
/** Mã kỹ thuật thường gặp → chữ cho người đọc. */
const CODE_LABEL = {
  TOEIC_FULL: 'Đề TOEIC đầy đủ',
  CONVERSATION: 'Hội thoại giao tiếp',
  SHORT_TALK: 'Bài nói theo chủ đề',
  NEWS_PODCAST: 'Tin tức & Podcast',
  DICTATION: 'Chép chính tả',
  TOEIC_PART_1: 'TOEIC Part 1',
  TOEIC_PART_2: 'TOEIC Part 2',
  TOEIC_PART_3: 'TOEIC Part 3',
  TOEIC_PART_4: 'TOEIC Part 4',
  STRUCTURED: 'Theo lộ trình',
  SELF_PACED: 'Tự học',
  EXAM_PREP: 'Luyện thi',
  VOCABULARY: 'Từ vựng',
  GRAMMAR: 'Ngữ pháp',
  LISTENING: 'Nghe',
  READING: 'Đọc',
  SPEAKING: 'Nói',
  PRONUNCIATION: 'Phát âm',
}
const codeLabel = (v) => CODE_LABEL[String(v).toUpperCase()] ?? v

const CHIPS = [
  { keys: ['cefrLevel', 'level'], format: (v) => String(v).toUpperCase() },
  { keys: ['lessonType', 'courseType'], format: codeLabel },
  { keys: ['topicName', 'topic'], format: (v) => (typeof v === 'object' ? v.name ?? v.title : v) },
  { keys: ['category'], format: codeLabel },
  { keys: ['partOfSpeech'] },
  { keys: ['accent'], format: (v) => `Giọng ${v}` },
  { keys: ['durationMinutes', 'estimatedMinutes'], format: (v) => `${v} phút` },
  { keys: ['totalQuestions'], format: (v) => `${v} câu hỏi` },
  { keys: ['passingScore'], format: (v) => `Điểm đạt ${v}` },
  { keys: ['xpReward'], format: (v) => `${v} XP` },
  { keys: ['isPremium'], format: (v) => (v ? 'Trả phí' : null) },
]

/** Các phần nội dung, theo thứ tự đọc của một bài học. */
const SECTIONS = [
  { keys: ['description', 'descriptionVi'], heading: 'Giới thiệu' },
  { keys: ['summary'], heading: 'Tóm tắt' },
  { keys: ['englishMeaning'], heading: 'Nghĩa tiếng Anh' },
  { keys: ['formula', 'structure'], heading: 'Cấu trúc' },
  { keys: ['passageText', 'content', 'body'], heading: 'Nội dung' },
  { keys: ['keyRules', 'rules'], heading: 'Quy tắc' },
  { keys: ['mouthShapeGuide', 'mouthPosition'], heading: 'Khẩu hình' },
  { keys: ['transcript'], heading: 'Lời thoại' },
  { keys: ['exampleEn', 'exampleVi'], heading: 'Ví dụ', render: 'example' },
  { keys: ['examples'], heading: 'Ví dụ' },
  { keys: ['keyVocabulary'], heading: 'Từ vựng' },
  { keys: ['sampleWords'], heading: 'Từ mẫu' },
  { keys: ['sampleSentences'], heading: 'Câu mẫu' },
  { keys: ['lessons'], heading: 'Bài học', render: 'lessons' },
  { keys: ['sections'], heading: 'Phần thi', render: 'examSections' },
  { keys: ['questions', 'sampleExercises', 'exercises'], heading: 'Câu hỏi', render: 'questions' },
  { keys: ['dialogue'], heading: 'Hội thoại', render: 'dialogue' },
  { keys: ['links'], heading: 'Video và tài liệu', render: 'links' },
  { keys: ['tags'], heading: 'Thẻ', render: 'tags' },
]

const MEDIA_IMAGE = ['thumbnailUrl', 'imageUrl']
const MEDIA_AUDIO = ['audioUrl']

const textOf = (v) =>
  typeof v === 'object' && v
    ? [v.text ?? v.content ?? v.title ?? v.sentence ?? v.word ?? v.en, v.ipaUs ?? v.ipa].filter(Boolean).join('  ')
    : v

function Question({ q, index }) {
  const text = q.questionText ?? q.question ?? q.content ?? q.prompt ?? q.text
  const options = Array.isArray(q.options) ? q.options : Array.isArray(q.choices) ? q.choices : []
  const answer = q.correctAnswer ?? q.answer ?? q.correctOption ?? q.correctIndex
  const isCorrect = (opt, i) => {
    const label = typeof opt === 'object' ? opt.text ?? opt.content ?? opt.label : opt
    const key = typeof opt === 'object' ? opt.key ?? opt.id : String.fromCharCode(65 + i)
    return answer != null && (String(answer) === String(label) || String(answer) === String(key) || answer === i)
  }
  return (
    <li className="rounded-lg border border-line bg-white p-3">
      <p className="text-sm font-medium text-navy-700">
        <span className="mr-1 text-ink-muted">Câu {index + 1}.</span>
        {text ? plain(text) : ''}
      </p>
      {options.length > 0 && (
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {options.map((opt, i) => {
            const correct = isCorrect(opt, i)
            return (
              <li
                key={i}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1 text-sm',
                  correct ? 'bg-[#DCFCE7] font-medium text-[#15803D]' : 'bg-canvas text-ink',
                )}
              >
                <span className="text-xs text-ink-muted">{String.fromCharCode(65 + i)}</span>
                <span className="flex-1">{String(textOf(opt) ?? '').replace(/^[A-D][.)]\s+/, '')}</span>
                {correct && <Check size={14} strokeWidth={2} />}
              </li>
            )
          })}
        </ul>
      )}
      {options.length === 0 && answer != null && <p className="mt-1 text-sm text-[#15803D]">Đáp án: {String(answer)}</p>}
      {q.explanation && <p className="mt-2 text-xs text-ink-muted">{plain(q.explanation)}</p>}
    </li>
  )
}

function SectionBody({ section, data }) {
  const value = first(data, section.keys)
  if (section.render === 'example') {
    return (
      <div className="text-sm">
        {data.exampleEn && <p className="italic text-ink">{data.exampleEn}</p>}
        {data.exampleVi && <p className="text-ink-muted">{data.exampleVi}</p>}
      </div>
    )
  }
  if (section.render === 'questions' && Array.isArray(value)) {
    return (
      <ol className="space-y-2">
        {value.map((q, i) => (
          <Question key={i} q={q && typeof q === 'object' ? q : { text: q }} index={i} />
        ))}
      </ol>
    )
  }
  if (section.render === 'examSections' && Array.isArray(value)) {
    return (
      <div className="space-y-4">
        {value.map((s, i) => (
          <div key={i} className="space-y-2">
            <p className="text-sm font-medium text-navy-700">{s.title || s.name || `Phần ${i + 1}`}</p>
            {s.instructions && <p className="text-sm text-ink-muted">{plain(s.instructions)}</p>}
            {Array.isArray(s.questions) && (
              <ol className="space-y-2">
                {s.questions.map((q, j) => (
                  <Question key={j} q={q} index={j} />
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
    )
  }
  if (section.render === 'lessons' && Array.isArray(value)) {
    return (
      <ol className="list-decimal space-y-1 pl-5 text-sm text-ink">
        {value.map((l, i) => (
          <li key={i}>{String(textOf(l) ?? `Bài ${i + 1}`)}</li>
        ))}
      </ol>
    )
  }
  if (section.render === 'dialogue' && Array.isArray(value)) {
    return (
      <ul className="space-y-1.5 text-sm">
        {value.map((l, i) => (
          <li key={i}>
            <span className="font-medium text-navy-700">{l.speaker || `Người ${i + 1}`}: </span>
            <span className="text-ink">{l.text}</span>
            {l.translation && <span className="block text-ink-muted">{l.translation}</span>}
          </li>
        ))}
      </ul>
    )
  }
  if (section.render === 'links' && Array.isArray(value)) {
    return (
      <ul className="space-y-1 text-sm">
        {value.map((l, i) => (
          <li key={i}>
            <a href={l.url} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
              {l.title || l.url}
            </a>
          </li>
        ))}
      </ul>
    )
  }
  if (section.render === 'tags' && Array.isArray(value)) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {value.map((t, i) => (
          <Badge key={i}>{String(textOf(t))}</Badge>
        ))}
      </div>
    )
  }
  if (Array.isArray(value)) {
    return (
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
        {value.map((v, i) => {
          const main = textOf(v)
          const sub = typeof v === 'object' && v ? v.translation ?? v.vi ?? v.meaningVi ?? v.meaning : null
          return (
            <li key={i}>
              {String(main ?? '')}
              {sub && <span className="text-ink-muted"> — {sub}</span>}
            </li>
          )
        })}
      </ul>
    )
  }
  return <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{plain(textOf(value) ?? '')}</p>
}

function OldValue({ section, data }) {
  if (section.keys.every((k) => isEmpty(data?.[k]))) return <p className="text-sm text-ink-muted">Trước đây chưa có.</p>
  return (
    <div className="mt-2 rounded-lg bg-canvas p-3 opacity-80">
      <p className="mb-1 text-xs text-ink-muted">Bản hiện tại</p>
      <SectionBody section={section} data={data} />
    </div>
  )
}

/** Hiển thị học liệu như trang xem chi tiết; phần nào giáo viên sửa được đánh dấu. */
function ContentDocument({ data, before, fallbackTitle }) {
  const [showOld, setShowOld] = useState(false)
  const comparing = Boolean(before)
  const changed = (keys) => comparing && keys.some((k) => !same(before[k], data[k]))

  const title = first(data, TITLE_KEYS) ?? fallbackTitle
  const subtitle = first(data, SUBTITLE_KEYS)
  const chips = CHIPS.map((c) => {
    const v = first(data, c.keys)
    if (isEmpty(v)) return null
    const label = c.format ? c.format(v) : v
    return label ? { label: String(label), changed: changed(c.keys) } : null
  }).filter(Boolean)
  const image = first(data, MEDIA_IMAGE)
  const audio = first(data, MEDIA_AUDIO)
  const sections = SECTIONS.filter((s) => s.keys.some((k) => !isEmpty(data[k])) || changed(s.keys))

  const changedNames = comparing
    ? [
        changed(TITLE_KEYS) || changed(SUBTITLE_KEYS) ? 'Tiêu đề' : null,
        chips.some((c) => c.changed) ? 'Thông tin chung' : null,
        changed(MEDIA_IMAGE) ? 'Hình ảnh' : null,
        changed(MEDIA_AUDIO) ? 'Âm thanh' : null,
        ...sections.filter((s) => changed(s.keys)).map((s) => s.heading),
      ].filter(Boolean)
    : []

  return (
    <div className="space-y-4">
      {comparing && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FEF3C7] px-3 py-2 text-sm text-[#A16207]">
          <span>{changedNames.length ? `Đã sửa: ${changedNames.join(', ')}` : 'Không có phần nào khác bản hiện tại'}</span>
          {changedNames.length > 0 && (
            <button type="button" onClick={() => setShowOld((v) => !v)} className="cursor-pointer font-medium hover:underline">
              {showOld ? 'Ẩn bản hiện tại' : 'So với bản hiện tại'}
            </button>
          )}
        </div>
      )}

      <div className={cn(changed(TITLE_KEYS) && 'border-l-2 border-[#A16207] pl-3')}>
        <h3 className="text-xl font-semibold text-navy-700">{title}</h3>
        {subtitle && subtitle !== title && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
        {showOld && changed(TITLE_KEYS) && (
          <p className="mt-1 text-sm text-ink-muted line-through">{first(before, TITLE_KEYS)}</p>
        )}
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <Badge key={c.label} tone={c.changed ? 'warning' : 'neutral'}>
              {c.label}
            </Badge>
          ))}
        </div>
      )}

      {image && (
        <img
          src={image}
          alt=""
          className={cn('max-h-56 rounded-xl border border-line object-cover', changed(MEDIA_IMAGE) && 'border-[#A16207]')}
        />
      )}
      {audio && <audio controls src={audio} className="w-full" />}

      {sections.map((s) => {
        const isChanged = changed(s.keys)
        return (
          <section key={s.heading} className={cn('space-y-2', isChanged && 'border-l-2 border-[#A16207] pl-3')}>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-semibold text-navy-700">{s.heading}</h4>
              {isChanged && <Badge tone="warning">Đã sửa</Badge>}
            </div>
            {s.keys.some((k) => !isEmpty(data[k])) ? (
              <SectionBody section={s} data={data} />
            ) : (
              <p className="text-sm text-ink-muted">Đã xoá phần này.</p>
            )}
            {showOld && isChanged && <OldValue section={s} data={before} />}
          </section>
        )
      })}
    </div>
  )
}

/** Mỗi mục của lần nhập hàng loạt: tiêu đề, nghĩa và nhãn. */
function ImportList({ items }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink-muted">{items.length} mục</p>
      <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
        {items.map((x, i) => {
          const data = x && typeof x === 'object' ? x : { title: x }
          const meta = [first(data, ['cefrLevel', 'level']), first(data, ['partOfSpeech']), first(data, ['topicName', 'topic'])]
            .filter((v) => !isEmpty(v) && typeof v !== 'object')
            .join(' · ')
          return (
            <li key={i} className="flex gap-3 px-4 py-3 text-sm">
              <span className="w-6 shrink-0 text-ink-muted">{i + 1}</span>
              <div className="min-w-0">
                <p className="font-medium text-ink">
                  {first(data, TITLE_KEYS) ?? `Mục ${i + 1}`}
                  {data.pronunciation && <span className="ml-2 font-normal text-ink-muted">{data.pronunciation}</span>}
                </p>
                {first(data, ['vietnameseMeaning', 'titleVi', 'description']) && (
                  <p className="text-ink-muted">{plain(first(data, ['vietnameseMeaning', 'titleVi', 'description']))}</p>
                )}
                {meta && <p className="text-xs text-ink-muted">{meta}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const NOTICE = {
  DELETE: { tone: 'bg-[#FEE2E2] text-[#B91C1C]', text: 'Đề nghị xoá. Sau khi duyệt, học liệu chuyển vào thùng rác.' },
  PUBLISH: { tone: 'bg-[#FEF3C7] text-[#A16207]', text: 'Đề nghị đổi trạng thái xuất bản của học liệu này.' },
  RESTORE: { tone: 'bg-[#DBEAFE] text-[#1D4ED8]', text: 'Đề nghị khôi phục học liệu từ thùng rác.' },
}

const BLANK_LINE = '\n\n'

/** Bài giảng lưu nội dung thành các khối (lý thuyết, từ vựng, hội thoại…): trải ra thành các phần để đọc. */
function expandBlocks(data) {
  let blocks = data?.contentBlocks
  if (typeof blocks === 'string') {
    try {
      blocks = JSON.parse(blocks)
    } catch {
      blocks = null
    }
  }
  if (!Array.isArray(blocks) || blocks.length === 0) return data
  const out = { ...data }
  delete out.contentBlocks
  const of = (type) => blocks.filter((b) => String(b?.type).toLowerCase() === type)
  const paragraph = (b) => [b.title, b.content].filter(Boolean).join(BLANK_LINE)
  const theory = of('theory').map(paragraph).join(BLANK_LINE)
  if (theory) out.content = theory
  const vocab = of('vocabulary').flatMap((b) => b.items || [])
  if (vocab.length) out.keyVocabulary = vocab
  const lines = of('dialogue').flatMap((b) => b.lines || [])
  if (lines.length) out.dialogue = lines
  const questions = of('quiz').flatMap((b) => b.questions || [])
  if (questions.length) out.questions = questions
  const links = [
    ...of('video').map((b) => ({ title: b.title || 'Video', url: b.videoUrl || b.url })),
    ...of('attachment').map((b) => ({ title: b.title || b.fileName || 'Tài liệu', url: b.fileUrl || b.url })),
  ].filter((l) => l.url)
  if (links.length) out.links = links
  return out
}

/** Xem trước yêu cầu duyệt dưới dạng nội dung học liệu. */
/** Bản hiện tại của học liệu (cho yêu cầu sửa / xoá / xuất bản). */
export function useReviewCurrent(detail) {
  const needsCurrent = Boolean(
    ['UPDATE', 'DELETE', 'PUBLISH', 'RESTORE'].includes(detail?.action) && detail?.resourceId && detail?.path,
  )
  const query = useQuery({
    queryKey: ['content-reviews', 'current', detail?.path],
    queryFn: () =>
      http.get(
        String(detail.path)
          .replace(/^\/api(\/v1)?(?=\/)/, '')
          .replace(/\/(restore|publish|unpublish|toggle-publish)$/, ''),
      ),
    enabled: needsCurrent,
    retry: 0,
    staleTime: 30000,
  })
  const current = query.data && typeof query.data === 'object' ? query.data : null
  return { current, loading: needsCurrent && query.isLoading }
}

function ReviewPreview({ detail }) {
  const action = detail.action
  const { current, loading } = useReviewCurrent(detail)
  const payload = detail.payload && typeof detail.payload === 'object' ? detail.payload : null

  if (loading) return <SkeletonText lines={8} />

  if (Array.isArray(payload)) return <ImportList items={payload} />

  const notice = detail.status === 'PENDING' ? NOTICE[action] : null
  const isUpdate = action === 'UPDATE' && payload
  // Bản sửa có thể chỉ gửi phần thay đổi: ghép lên bản hiện tại để xem trọn bài.
  const data = expandBlocks(isUpdate ? { ...(current || {}), ...payload } : payload || current || { title: detail.title })

  return (
    <div className="space-y-4">
      {notice && <div className={cn('rounded-lg px-3 py-2 text-sm', notice.tone)}>{notice.text}</div>}
      {!payload && !current && !['CREATE', 'IMPORT'].includes(action) ? (
        <div className="space-y-1">
          {detail.title && <p className="text-base font-semibold text-navy-700">{detail.title}</p>}
          <p className="text-sm text-ink-muted">Học liệu này không còn trong kho nên không xem được nội dung.</p>
        </div>
      ) : (
        <ContentDocument data={data} before={isUpdate ? current : null} fallbackTitle={detail.title || 'Chưa có tiêu đề'} />
      )}
    </div>
  )
}

export default ReviewPreview
