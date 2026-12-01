// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/api', () => ({
  http: {
    get: vi.fn(() =>
      Promise.resolve({ id: 5, title: 'Present Simple', cefrLevel: 'A1', content: 'Nội dung cũ', questions: [] }),
    ),
  },
}))

import ReviewPreview from './ReviewPreview'

const renderPreview = (detail) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ReviewPreview detail={detail} />
    </QueryClientProvider>,
  )

describe('ReviewPreview hiển thị như nội dung học liệu', () => {
  afterEach(cleanup)

  it('bài mới: tiêu đề, cấp độ, nội dung và câu hỏi, không lộ tên trường kỹ thuật', () => {
    renderPreview({
      action: 'CREATE',
      title: 'Thì hiện tại đơn',
      payload: {
        id: 1,
        authorId: 9,
        title: 'Present Simple',
        titleVi: 'Thì hiện tại đơn',
        cefrLevel: 'a1',
        content: '<p>Dùng cho thói quen.</p>',
        questions: [{ questionText: 'She ___ to school.', options: ['go', 'goes'], correctAnswer: 'goes' }],
      },
    })
    expect(screen.getByRole('heading', { name: 'Present Simple' })).toBeTruthy()
    expect(screen.getByText('A1')).toBeTruthy()
    expect(screen.getByText('Dùng cho thói quen.')).toBeTruthy()
    expect(screen.getByText('She ___ to school.')).toBeTruthy()
    expect(screen.queryByText(/authorId|cefrLevel|Author Id/)).toBeNull()
  })

  it('bản sửa: đánh dấu phần đã sửa và xem được bản hiện tại', async () => {
    renderPreview({
      action: 'UPDATE',
      resourceId: 5,
      path: '/api/v1/grammar/5',
      payload: { title: 'Present Simple', content: 'Nội dung mới' },
    })
    expect(await screen.findByText('Đã sửa: Nội dung')).toBeTruthy()
    expect(screen.getByText('Nội dung mới')).toBeTruthy()
    fireEvent.click(screen.getByText('So với bản hiện tại'))
    expect(screen.getByText('Nội dung cũ')).toBeTruthy()
  })

  it('nhập hàng loạt: danh sách từng mục', () => {
    renderPreview({
      action: 'IMPORT',
      payload: [
        { word: 'apple', vietnameseMeaning: 'quả táo' },
        { word: 'book', vietnameseMeaning: 'quyển sách' },
      ],
    })
    expect(screen.getByText('2 mục')).toBeTruthy()
    expect(screen.getByText('quyển sách')).toBeTruthy()
  })
})
