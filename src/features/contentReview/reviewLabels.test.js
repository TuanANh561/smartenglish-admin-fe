import { describe, expect, it } from 'vitest'
import { isResubmitted, resubmitRoute } from './reviewLabels'

describe('Sửa và gửi lại yêu cầu bị từ chối', () => {
  it('yêu cầu thêm mới bị từ chối mở form sửa theo mã pending', () => {
    const r = { id: 13, resourceType: 'READING_PASSAGE', action: 'CREATE', status: 'REJECTED', payload: { titleEn: 'A' } }
    expect(resubmitRoute(r)).toBe('/app/hoc-lieu/bai-doc/pending-13/chinh-sua')
  })

  it('yêu cầu sửa bị từ chối mở form của học liệu gốc', () => {
    const r = { id: 30, resourceType: 'GRAMMAR_LESSON', resourceId: '5', action: 'UPDATE', status: 'REJECTED' }
    expect(resubmitRoute(r)).toBe('/app/hoc-lieu/ngu-phap/5/chinh-sua')
  })

  it('không cho sửa lại khi chưa bị từ chối, nhập hàng loạt hoặc yêu cầu xoá', () => {
    expect(resubmitRoute({ id: 1, resourceType: 'WORD', action: 'CREATE', status: 'PENDING', payload: {} })).toBeNull()
    expect(resubmitRoute({ id: 2, resourceType: 'WORD', action: 'IMPORT', status: 'REJECTED', payload: [{}] })).toBeNull()
    expect(resubmitRoute({ id: 3, resourceType: 'COURSE', action: 'DELETE', status: 'REJECTED', resourceId: '9' })).toBeNull()
  })

  it('nhận biết yêu cầu gửi lại sau khi bị từ chối', () => {
    expect(isResubmitted({ status: 'PENDING', reviewNote: 'Thiếu ví dụ' })).toBe(true)
    expect(isResubmitted({ status: 'PENDING', reviewNote: null })).toBe(false)
    expect(isResubmitted({ status: 'REJECTED', reviewNote: 'x' })).toBe(false)
    expect(isResubmitted({ resubmitted: false, status: 'PENDING', reviewNote: 'x' })).toBe(false)
  })
})
