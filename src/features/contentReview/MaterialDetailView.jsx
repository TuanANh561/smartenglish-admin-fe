import { useEffect, useState } from 'react'
import { parseDuration, playListeningLessonFull, stopAudio } from '@/lib/ipaHelper'
import GrammarDetailDrawer from '@/features/grammar/components/GrammarDetailDrawer'
import { normalizeLesson as normalizeGrammar } from '@/features/grammar/grammarLessonApi'
import ListeningDetailDrawer from '@/features/listening/components/ListeningDetailDrawer'
import { normalizeLesson as normalizeListening } from '@/features/listening/listeningLessonApi'
import PronunciationDetailDrawer from '@/features/pronunciation/components/PronunciationDetailDrawer'
import ReadingDetailPanel from '@/features/reading/components/ReadingDetailDrawer'
import { normalizePassage } from '@/features/reading/readingApi'

const safe = (normalize, raw) => {
  try {
    return normalize(raw) || raw
  } catch {
    return raw
  }
}

/** Loại học liệu có trang chi tiết riêng: hiển thị yêu cầu duyệt giống hệt khi bài đã được thêm. */
export const MATERIAL_VIEWS = {
  GRAMMAR_LESSON: (item) => safe(normalizeGrammar, item),
  READING_PASSAGE: (item) => safe(normalizePassage, item),
  LISTENING_LESSON: (item) => safe(normalizeListening, item),
  PRONUNCIATION_LESSON: (item) => ({
    ...item,
    level: item.cefrLevel || item.level,
    sampleWords: (item.sampleWords || []).filter((w) => String(w?.word ?? '').trim()),
    sampleSentences: (item.sampleSentences || []).filter((x) => String(x?.text ?? '').trim()),
  }),
}

/** Nội dung bài học cần duyệt (bản mới với yêu cầu sửa), hoặc null nếu không dựng được. */
export function reviewItemOf(detail, current) {
  const toView = MATERIAL_VIEWS[detail?.resourceType]
  const payload = detail?.payload
  if (!toView || Array.isArray(payload) || !['CREATE', 'UPDATE'].includes(detail.action)) return null
  if (detail.action === 'UPDATE' && !current) return null
  const raw = detail.action === 'UPDATE' ? { ...current, ...(payload || {}) } : payload
  if (!raw || typeof raw !== 'object') return null
  return toView({ ...raw, id: raw.id ?? `review-${detail.id}`, status: raw.status ?? 'draft' })
}

function ListeningView({ lesson, footer }) {
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState({ current: 0, duration: 0 })

  useEffect(() => () => stopAudio(), [])

  const play = (startAt = 0) => {
    setPlaying(true)
    playListeningLessonFull(lesson, () => setPlaying(false), {
      startAt,
      onProgress: ({ currentTime, duration }) => setTime({ current: currentTime, duration: duration || 0 }),
      onFallback: () => setTime({ current: 0, duration: parseDuration(lesson.duration) }),
    })
  }

  return (
    <ListeningDetailDrawer
      lesson={lesson}
      isPlaying={playing}
      currentTime={time.current}
      playbackDuration={time.duration}
      onPlayToggle={(e) => {
        e?.stopPropagation?.()
        if (playing) {
          stopAudio()
          setPlaying(false)
        } else play()
      }}
      onSeek={(t) => {
        stopAudio()
        play(Math.max(0, t))
      }}
      footer={footer}
    />
  )
}

/** Hiển thị học liệu bằng đúng giao diện chi tiết của trang học liệu tương ứng. */
function MaterialDetailView({ resourceType, item, footer }) {
  if (resourceType === 'GRAMMAR_LESSON') return <GrammarDetailDrawer inline activeLesson={item} footer={footer} />
  if (resourceType === 'PRONUNCIATION_LESSON') return <PronunciationDetailDrawer inline activeLesson={item} footer={footer} />
  if (resourceType === 'READING_PASSAGE') return <ReadingDetailPanel passage={item} footer={footer} />
  if (resourceType === 'LISTENING_LESSON') return <ListeningView lesson={item} footer={footer} />
  return null
}

export default MaterialDetailView
