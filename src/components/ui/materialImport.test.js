import { describe, expect, it } from 'vitest'
import { parseJsonItems } from './MaterialImportModal'
import { IMPORT_TEMPLATES, buildJsonSample, cleanTemplateItem, jsonFieldGuide, validateTemplateItem } from './materialImport'

describe('Mẫu nhập học liệu (JSON)', () => {
  it('dữ liệu mẫu của mọi loại đều hợp lệ và đọc lại được', () => {
    Object.values(IMPORT_TEMPLATES).forEach((t) => {
      const items = parseJsonItems(JSON.stringify(buildJsonSample(t)))
      expect(items.length).toBeGreaterThan(0)
      items.forEach((item) => expect(validateTemplateItem(item, t)).toBeNull())
    })
  })

  it('bảng định dạng liệt kê khoá bắt buộc và khoá của câu hỏi', () => {
    const guide = jsonFieldGuide(IMPORT_TEMPLATES.grammar)
    expect(guide.find((g) => g.key === 'title')).toMatchObject({ required: true })
    expect(guide.map((g) => g.key)).toContain('questions[].correctIndex')
    expect(guide.find((g) => g.key === 'cefrLevel').note).toContain('A1')
  })

  it('chuẩn hoá cấp độ và quy tắc dạng chuỗi', () => {
    const item = cleanTemplateItem({ title: 'X', cefrLevel: 'b1', keyRules: 'Quy tắc 1\nQuy tắc 2' }, IMPORT_TEMPLATES.grammar)
    expect(item.cefrLevel).toBe('B1')
    expect(item.keyRules).toEqual(['Quy tắc 1', 'Quy tắc 2'])
  })

  it('báo lỗi tiếng Việt khi thiếu trường bắt buộc hoặc sai giá trị', () => {
    const t = IMPORT_TEMPLATES.pronunciation
    expect(validateTemplateItem({ title: 'Âm /θ/' }, t)).toBe('Thiếu ký hiệu IPA (ipaSymbol)')
    expect(validateTemplateItem({ title: 'x', ipaSymbol: '/θ/', cefrLevel: 'Z9' }, t)).toBe('Cấp độ phải là A1-C2')
    expect(
      validateTemplateItem(
        { titleEn: 'A', passageText: 'B', questions: [{ question: 'Q', options: ['a', 'b'], correctIndex: 3 }] },
        IMPORT_TEMPLATES.reading,
      ),
    ).toBe('Câu hỏi 1 có đáp án đúng không hợp lệ')
  })
})
