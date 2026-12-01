/**
 * Mẫu nhập hàng loạt (JSON) cho từng loại học liệu: mảng các bài theo đúng khoá trong `field` của từng cột,
 * các danh sách con (câu hỏi, ví dụ, từ mẫu…) nằm ngay trong từng bài.
 */

const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

const questionSheet = {
  sheet: 'Câu hỏi',
  field: 'questions',
  columns: [
    { field: 'question', header: 'Câu hỏi', example: ['How many people is the table for?', 'What time is the booking?'] },
    { field: 'A', header: 'A', example: ['One', '6 pm'] },
    { field: 'B', header: 'B', example: ['Two', '7 pm'] },
    { field: 'C', header: 'C', example: ['Three', '8 pm'] },
    { field: 'D', header: 'D', example: ['Four', '9 pm'] },
    { field: 'answer', header: 'Đáp án đúng (A-D)', example: ['B', 'B'] },
    { field: 'explanation', header: 'Giải thích', example: ["Người nói đặt bàn 'for two'.", "Người nói chọn 'seven o'clock'."] },
  ],
  build: (r) => {
    const options = ['A', 'B', 'C', 'D'].map((k) => String(r[k] ?? '').trim()).filter(Boolean)
    const letter = String(r.answer ?? '').trim().toUpperCase()
    return {
      question: String(r.question ?? '').trim(),
      options,
      correctIndex: Math.max(0, ['A', 'B', 'C', 'D'].indexOf(letter)),
      explanation: String(r.explanation ?? '').trim(),
      _answer: letter,
    }
  },
}

export const IMPORT_TEMPLATES = {
  grammar: {
    label: 'bài ngữ pháp',
    fileName: 'mau-nhap-ngu-phap',
    sheet: 'Bài ngữ pháp',
    columns: [
      { field: 'title', header: 'Tiêu đề', required: true, example: ['Present Perfect', 'First Conditional'] },
      { field: 'topic', header: 'Chủ đề', example: ['Tenses', 'Conditionals'] },
      { field: 'cefrLevel', header: 'Cấp độ (A1-C2)', kind: 'cefr', example: ['B1', 'B1'] },
      { field: 'formula', header: 'Công thức', example: ['S + have/has + V3', 'If + S + V(s/es), S + will + V'] },
      { field: 'description', header: 'Mô tả', example: ['Diễn tả việc đã xảy ra, còn liên quan tới hiện tại.', 'Điều kiện có thể xảy ra ở tương lai.'] },
      { field: 'keyRules', header: 'Quy tắc (mỗi dòng một quy tắc)', kind: 'lines', example: ['Dùng since + mốc thời gian\nDùng for + khoảng thời gian', 'Mệnh đề If dùng hiện tại đơn'] },
    ],
    children: [
      {
        sheet: 'Ví dụ',
        field: 'examples',
        columns: [
          { field: 'en', header: 'Câu tiếng Anh', example: ['I have lived here since 2020.', 'If it rains, we will stay home.'] },
          { field: 'vi', header: 'Nghĩa tiếng Việt', example: ['Tôi đã sống ở đây từ năm 2020.', 'Nếu trời mưa, chúng tôi sẽ ở nhà.'] },
        ],
      },
      questionSheet,
    ],
  },
  reading: {
    label: 'bài đọc',
    fileName: 'mau-nhap-bai-doc',
    sheet: 'Bài đọc',
    columns: [
      { field: 'titleEn', header: 'Tiêu đề tiếng Anh', required: true, example: ['A Day at the Market', 'My First Job'] },
      { field: 'titleVi', header: 'Tiêu đề tiếng Việt', example: ['Một ngày ở chợ', 'Công việc đầu tiên'] },
      { field: 'topic', header: 'Chủ đề', example: ['Daily Life', 'Work'] },
      { field: 'cefrLevel', header: 'Cấp độ (A1-C2)', kind: 'cefr', example: ['A2', 'B1'] },
      { field: 'estimatedMin', header: 'Thời gian đọc (phút)', kind: 'number', example: [5, 8] },
      { field: 'description', header: 'Mô tả', example: ['Bài đọc về đi chợ cuối tuần.', 'Kể về ngày đi làm đầu tiên.'] },
      { field: 'passageText', header: 'Đoạn văn', required: true, example: ['Every Sunday, Anna goes to the market with her mother...', 'I started my first job last summer...'] },
    ],
    children: [
      {
        sheet: 'Từ vựng',
        field: 'keyVocabulary',
        columns: [
          { field: 'word', header: 'Từ', example: ['market', 'colleague'] },
          { field: 'ipaUs', header: 'Phiên âm', example: ['/ˈmɑːrkɪt/', '/ˈkɑːliːɡ/'] },
          { field: 'meaningVi', header: 'Nghĩa', example: ['chợ', 'đồng nghiệp'] },
        ],
      },
      questionSheet,
    ],
  },
  listening: {
    label: 'bài nghe',
    fileName: 'mau-nhap-bai-nghe',
    sheet: 'Bài nghe',
    columns: [
      { field: 'title', header: 'Tiêu đề', required: true, example: ['Booking a table', 'At the airport'] },
      { field: 'description', header: 'Mô tả', example: ['Hội thoại đặt bàn ở nhà hàng.', 'Làm thủ tục ở sân bay.'] },
      {
        field: 'category',
        header: 'Dạng bài',
        kind: 'enum',
        values: ['CONVERSATION', 'SHORT_TALK', 'NEWS_PODCAST', 'DICTATION', 'TOEIC_PART_1', 'TOEIC_PART_2', 'TOEIC_PART_3', 'TOEIC_PART_4'],
        example: ['CONVERSATION', 'CONVERSATION'],
      },
      { field: 'topic', header: 'Chủ đề', example: ['Du lịch', 'Du lịch'] },
      { field: 'accent', header: 'Giọng (US Accent / UK Accent)', example: ['US Accent', 'UK Accent'] },
      { field: 'cefrLevel', header: 'Cấp độ (A1-C2)', kind: 'cefr', example: ['A2', 'B1'] },
      { field: 'duration', header: 'Thời lượng (mm:ss)', example: ['00:40', '01:10'] },
      { field: 'audioUrl', header: 'Link âm thanh', example: ['https://example.com/audio/booking.mp3', ''] },
      {
        field: 'transcript',
        header: 'Lời thoại',
        example: ["A: I'd like to book a table for two tonight. B: Sure, what time? A: Seven o'clock, please.", 'A: Can I see your passport, please? B: Here you are.'],
      },
    ],
    children: [questionSheet],
  },
  pronunciation: {
    label: 'bài phát âm',
    fileName: 'mau-nhap-phat-am',
    sheet: 'Bài phát âm',
    columns: [
      { field: 'title', header: 'Tiêu đề', required: true, example: ['Long vowel /iː/', 'Consonant /θ/'] },
      { field: 'ipaSymbol', header: 'Ký hiệu IPA', required: true, example: ['/iː/', '/θ/'] },
      {
        field: 'category',
        header: 'Nhóm âm',
        kind: 'enum',
        values: ['Vowels', 'Consonants', 'Diphthongs', 'Stress', 'Intonation'],
        example: ['Vowels', 'Consonants'],
      },
      { field: 'cefrLevel', header: 'Cấp độ (A1-C2)', kind: 'cefr', example: ['A2', 'B1'] },
      { field: 'description', header: 'Mô tả', example: ['Nguyên âm dài, kéo dài hơn /ɪ/.', 'Âm gió, đặt lưỡi giữa hai hàm răng.'] },
      { field: 'mouthShapeGuide', header: 'Khẩu hình', example: ['Môi kéo sang hai bên như khi cười.', 'Đầu lưỡi chạm nhẹ răng trên, thổi hơi ra.'] },
    ],
    children: [
      {
        sheet: 'Từ mẫu',
        field: 'sampleWords',
        columns: [
          { field: 'word', header: 'Từ', example: ['sheep', 'think'] },
          { field: 'ipa', header: 'Phiên âm', example: ['/ʃiːp/', '/θɪŋk/'] },
          { field: 'meaning', header: 'Nghĩa', example: ['con cừu', 'suy nghĩ'] },
        ],
      },
      {
        sheet: 'Câu mẫu',
        field: 'sampleSentences',
        columns: [
          { field: 'text', header: 'Câu', example: ['Please keep the sheep clean.', 'I think it is Thursday.'] },
          { field: 'ipa', header: 'Phiên âm', example: ['', ''] },
        ],
      },
    ],
  },
  course: {
    label: 'khoá học',
    fileName: 'mau-nhap-khoa-hoc',
    sheet: 'Khoá học',
    columns: [
      { field: 'titleVi', header: 'Tiêu đề tiếng Việt', required: true, example: ['Giao tiếp nhà hàng', 'Luyện thi TOEIC 600'] },
      { field: 'titleEn', header: 'Tiêu đề tiếng Anh', example: ['Restaurant English', 'TOEIC 600 Prep'] },
      { field: 'descriptionVi', header: 'Mô tả', example: ['Mẫu câu gọi món, đặt bàn và thanh toán.', 'Lộ trình luyện đề TOEIC mục tiêu 600.'] },
      {
        field: 'courseType',
        header: 'Loại khoá học',
        kind: 'enum',
        values: ['STRUCTURED', 'SELF_PACED', 'EXAM_PREP', 'CONVERSATION'],
        example: ['CONVERSATION', 'EXAM_PREP'],
      },
      { field: 'cefrLevelMin', header: 'Cấp độ từ (A1-C2)', kind: 'cefr', example: ['A2', 'B1'] },
      { field: 'cefrLevelMax', header: 'Cấp độ đến (A1-C2)', kind: 'cefr', example: ['B1', 'B2'] },
      { field: 'totalLessons', header: 'Số bài', kind: 'number', example: [6, 20] },
      { field: 'estimatedHours', header: 'Số giờ học', kind: 'number', example: [4, 30] },
      { field: 'isPremium', header: 'Trả phí (Có/Không)', kind: 'bool', example: ['Không', 'Có'] },
    ],
    children: [],
  },
}

const exampleRows = (columns) => {
  const n = Math.max(...columns.map((c) => c.example?.length ?? 0), 0)
  return Array.from({ length: n }, (_, i) => columns.map((c) => c.example?.[i] ?? ''))
}

function convert(column, value) {
  if (value === undefined || value === null || value === '') return column.kind === 'lines' ? [] : undefined
  if (column.kind === 'number') return Number(value)
  if (column.kind === 'bool') return /^(có|co|true|1|yes|x)$/i.test(String(value).trim())
  if (column.kind === 'cefr') return String(value).trim().toUpperCase()
  if (column.kind === 'lines')
    return Array.isArray(value)
      ? value
      : String(value)
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
  return typeof value === 'string' ? value.trim() : value
}

/** Dữ liệu mẫu (2 bài) đúng định dạng JSON cần nhập. */
export function buildJsonSample(template) {
  return exampleRows(template.columns).map((row, i) => {
    const item = Object.fromEntries(template.columns.map((c, j) => [c.field, convert(c, row[j])]))
    template.children.forEach((child) => {
      const raw = Object.fromEntries(child.columns.map((c) => [c.field, c.example?.[i] ?? '']))
      const built = child.build ? child.build(raw) : raw
      delete built._answer
      item[child.field] = [built]
    })
    return item
  })
}

const QUESTION_FIELDS = [
  { key: 'question', label: 'Nội dung câu hỏi', required: true },
  { key: 'options', label: 'Các lựa chọn', note: 'Mảng 2-4 chuỗi', required: true },
  { key: 'correctIndex', label: 'Vị trí đáp án đúng', note: 'Số, 0 là lựa chọn đầu tiên' },
  { key: 'explanation', label: 'Giải thích' },
]

const typeNote = (c) =>
  c.kind === 'cefr'
    ? CEFR.join(', ')
    : c.kind === 'enum'
      ? c.values.join(', ')
      : c.kind === 'number'
        ? 'Số'
        : c.kind === 'bool'
          ? 'true hoặc false'
          : c.kind === 'lines'
            ? 'Mảng chuỗi'
            : 'Chuỗi'

const plainLabel = (c) => (c.kind ? c.header.split(' (')[0] : c.header)

/** Bảng mô tả các khoá JSON: khoá, ý nghĩa, bắt buộc, kiểu / giá trị hợp lệ. */
export function jsonFieldGuide(template) {
  const rows = template.columns.map((c) => ({ key: c.field, label: plainLabel(c), required: Boolean(c.required), note: typeNote(c) }))
  template.children.forEach((child) => {
    const fields =
      child === questionSheet
        ? QUESTION_FIELDS
        : child.columns.map((c) => ({ key: c.field, label: plainLabel(c), note: typeNote(c) }))
    rows.push({ key: child.field, label: child.sheet, note: 'Mảng đối tượng' })
    fields.forEach((f) =>
      rows.push({ key: `${child.field}[].${f.key}`, label: f.label, required: Boolean(f.required), note: f.note ?? 'Chuỗi', child: true }),
    )
  })
  return rows
}

/** Tải file JSON mẫu riêng cho loại học liệu. */
export function downloadJsonTemplate(template) {
  const blob = new Blob([JSON.stringify(buildJsonSample(template), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${template.fileName}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Kiểm tra một bài theo mẫu; trả câu lỗi tiếng Việt hoặc null. */
export function validateTemplateItem(item, template) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return 'Mỗi bài phải là một đối tượng { }'
  for (const c of template.columns) {
    const v = item[c.field]
    const empty = v === undefined || v === null || String(v).trim() === ''
    if (c.required && empty) return `Thiếu ${plainLabel(c).charAt(0).toLowerCase()}${plainLabel(c).slice(1)} (${c.field})`
    if (empty) continue
    if (c.kind === 'cefr' && !CEFR.includes(String(v).toUpperCase())) return `${plainLabel(c)} phải là A1-C2`
    if (c.kind === 'enum' && !c.values.includes(v)) return `${plainLabel(c)} không hợp lệ`
    if (c.kind === 'number' && Number.isNaN(Number(v))) return `${plainLabel(c)} phải là số`
    if (c.kind === 'lines' && !Array.isArray(v) && typeof v !== 'string') return `${plainLabel(c)} phải là mảng chuỗi`
  }
  for (const child of template.children) {
    const list = item[child.field]
    if (list !== undefined && !Array.isArray(list)) return `${child.sheet} (${child.field}) phải là mảng`
  }
  const questions = Array.isArray(item.questions) ? item.questions : []
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    if (!String(q?.question ?? '').trim()) return `Câu hỏi ${i + 1} thiếu nội dung`
    if (!Array.isArray(q.options) || q.options.length < 2) return `Câu hỏi ${i + 1} cần ít nhất 2 lựa chọn`
    const idx = q.correctIndex
    if (idx !== undefined && (!Number.isInteger(idx) || idx < 0 || idx >= q.options.length))
      return `Câu hỏi ${i + 1} có đáp án đúng không hợp lệ`
  }
  return null
}

/** Chuẩn hoá trước khi gửi: CEFR viết hoa, danh sách dạng chuỗi tách theo dòng, số đúng kiểu. */
export function cleanTemplateItem(item, template) {
  if (!template) return item
  const out = { ...item }
  template.columns.forEach((c) => {
    if (out[c.field] !== undefined && out[c.field] !== null && out[c.field] !== '') out[c.field] = convert(c, out[c.field])
  })
  if (Array.isArray(out.questions)) out.questions = out.questions.map((q) => ({ ...q, correctIndex: q.correctIndex ?? 0 }))
  return out
}
