import { useMemo, useRef, useState } from 'react'
import { Copy, Download, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Tabs from '@/components/ui/Tabs'
import { useAuthStore } from '@/store/authStore'
import { buildJsonSample, cleanTemplateItem, downloadJsonTemplate, jsonFieldGuide, validateTemplateItem } from './materialImport'

/** Đọc JSON: chấp nhận mảng, hoặc đối tượng có `items` / `data`, hoặc một đối tượng lẻ. */
export function parseJsonItems(text) {
  const parsed = JSON.parse(text)
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.items)) return parsed.items
  if (Array.isArray(parsed?.data)) return parsed.data
  if (parsed && typeof parsed === 'object') return [parsed]
  throw new Error('JSON phải là một mảng các bài.')
}

const CHILD_LABEL = {
  questions: 'câu hỏi',
  examples: 'ví dụ',
  keyVocabulary: 'từ vựng',
  sampleWords: 'từ mẫu',
  sampleSentences: 'câu mẫu',
}

const TABS = [
  { value: 'json', label: 'Nhập JSON' },
  { value: 'sample', label: 'File mẫu' },
]

/** Đọc nội dung ô nhập; trả về danh sách bài kèm lỗi kiểm tra, hoặc câu lỗi cú pháp. */
function readText(text, template) {
  if (!text.trim()) return { items: null, error: '' }
  try {
    const list = parseJsonItems(text)
    return { items: list.map((item) => ({ item, error: validateTemplateItem(item, template) })), error: '' }
  } catch (e) {
    return { items: null, error: e instanceof SyntaxError ? 'JSON không đúng cú pháp' : e.message }
  }
}

/**
 * Nhập học liệu hàng loạt bằng JSON (dán vào ô hoặc tải file), kèm tab File mẫu mô tả định dạng.
 * Quản trị viên: thêm thẳng vào kho. Giáo viên: mỗi bài thành một yêu cầu chờ duyệt.
 */
function MaterialImportModal({ open, onClose, template, titleOf, toPayload, create, onDone }) {
  const role = String(useAuthStore((s) => s.user?.role) || '').toLowerCase()
  const isTeacher = role === 'teacher'
  const fileRef = useRef(null)
  const [tab, setTab] = useState('json')
  const [text, setText] = useState('')
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(0)

  const sampleText = useMemo(() => JSON.stringify(buildJsonSample(template), null, 2), [template])
  const guide = useMemo(() => jsonFieldGuide(template), [template])
  const { items, error: parseError } = useMemo(() => readText(text, template), [text, template])
  const valid = (items ?? []).filter((r) => !r.error)

  const close = () => {
    if (running) return
    setText('')
    setTab('json')
    setDone(0)
    onClose?.()
  }

  const onFile = async (file) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.json')) {
      toast.error('Chỉ hỗ trợ file .json')
      return
    }
    setText(await file.text())
    setTab('json')
  }

  const copySample = async () => {
    try {
      await navigator.clipboard.writeText(sampleText)
      toast.success('Đã sao chép JSON mẫu')
    } catch {
      toast.error('Không sao chép được, hãy chọn và sao chép thủ công')
    }
  }

  const run = async () => {
    setRunning(true)
    setDone(0)
    let ok = 0
    const failed = []
    for (const row of valid) {
      try {
        const item = cleanTemplateItem(row.item, template)
        await create(toPayload ? toPayload(item) : item)
        ok++
      } catch (e) {
        failed.push(`${titleOf(row.item) || 'Bài không tên'}: ${e?.message || 'lỗi'}`)
      }
      setDone((d) => d + 1)
    }
    setRunning(false)
    if (ok > 0) {
      toast.success(isTeacher ? `Đã gửi ${ok} ${template.label} chờ duyệt` : `Đã nhập ${ok} ${template.label}`, {
        duration: 5000,
      })
    }
    if (failed.length > 0) toast.error(`${failed.length} bài lỗi. ${failed.slice(0, 2).join('; ')}`, { duration: 8000 })
    onDone?.()
    setText('')
    setDone(0)
    onClose?.()
  }

  const summary = (item) =>
    Object.entries(CHILD_LABEL)
      .filter(([k]) => Array.isArray(item?.[k]) && item[k].length > 0)
      .map(([k, label]) => `${item[k].length} ${label}`)
      .join(' · ')

  return (
    <Modal open={open} onClose={close} title={`Nhập ${template.label}`} className="max-w-3xl">
      <div className="space-y-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />

        {tab === 'json' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()} disabled={running}>
                Tải file JSON
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setText(sampleText)} disabled={running}>
                Dùng dữ liệu mẫu
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  onFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={running}
              spellCheck={false}
              rows={10}
              placeholder={`Dán JSON vào đây, ví dụ:\n[\n  { ${guide
                .filter((g) => g.required && !g.child)
                .map((g) => `"${g.key}": "..."`)
                .join(', ')} }\n]`}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 font-mono text-xs text-ink outline-none focus:border-brand-500"
            />
            {parseError && <p className="text-sm text-[#B91C1C]">{parseError}</p>}

            {items && (
              <div className="max-h-64 overflow-y-auto rounded-lg border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-canvas text-xs uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="w-10 px-3 py-2">#</th>
                      <th className="px-3 py-2">Bài</th>
                      <th className="w-16 px-3 py-2">Cấp độ</th>
                      <th className="w-56 px-3 py-2">Kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {items.map((row, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 text-ink-muted">{i + 1}</td>
                        <td className="px-3 py-2">
                          <p className="truncate text-ink">{titleOf(row.item) || 'Chưa có tiêu đề'}</p>
                          {summary(row.item) && <p className="text-xs text-ink-muted">{summary(row.item)}</p>}
                        </td>
                        <td className="px-3 py-2 text-ink-muted">{row.item?.cefrLevel || row.item?.cefrLevelMin || ''}</td>
                        <td className="px-3 py-2">
                          {row.error ? <Badge tone="danger">{row.error}</Badge> : <Badge tone="success">Hợp lệ</Badge>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" icon={Download} onClick={() => downloadJsonTemplate(template)}>
                Tải file mẫu
              </Button>
              <Button size="sm" variant="secondary" icon={Copy} onClick={copySample}>
                Sao chép
              </Button>
            </div>
            <div className="max-h-56 overflow-y-auto rounded-lg border border-line">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-canvas text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-3 py-2">Khoá</th>
                    <th className="px-3 py-2">Ý nghĩa</th>
                    <th className="px-3 py-2">Kiểu / giá trị</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {guide.map((g) => (
                    <tr key={g.key}>
                      <td className={g.child ? 'px-3 py-1.5 pl-6 font-mono text-xs text-ink' : 'px-3 py-1.5 font-mono text-xs text-navy-700'}>
                        {g.key}
                      </td>
                      <td className="px-3 py-1.5 text-ink">
                        {g.label}
                        {g.required && <span className="text-[#B91C1C]"> *</span>}
                      </td>
                      <td className="px-3 py-1.5 text-xs text-ink-muted">{g.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <pre className="max-h-56 overflow-auto rounded-lg border border-line bg-canvas p-3 font-mono text-xs text-ink">
              {sampleText}
            </pre>
          </>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-sm text-ink-muted">
            {running
              ? `Đang xử lý ${done}/${valid.length}`
              : items
                ? `${valid.length}/${items.length} bài hợp lệ`
                : isTeacher
                  ? 'Bài nhập vào sẽ chờ quản trị viên duyệt'
                  : ''}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={close} disabled={running}>
              Đóng
            </Button>
            <Button onClick={run} loading={running} disabled={valid.length === 0}>
              {isTeacher ? `Gửi duyệt ${valid.length || ''} bài` : `Nhập ${valid.length || ''} bài`}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default MaterialImportModal
