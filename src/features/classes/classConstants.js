/**
 * classConstants.js
 * Các hằng số hiển thị trạng thái và cấp độ cho Lớp học
 */

// Trạng thái lớp học
export const CLASS_STATUS = {
  active:   { label: 'Đang diễn ra', tone: 'success',  dot: '#22c55e' },
  ACTIVE:   { label: 'Đang diễn ra', tone: 'success',  dot: '#22c55e' },
  ended:    { label: 'Đã kết thúc',  tone: 'neutral',  dot: '#94a3b8' },
  ENDED:    { label: 'Đã kết thúc',  tone: 'neutral',  dot: '#94a3b8' },
  upcoming: { label: 'Sắp khai giảng', tone: 'warning', dot: '#f59e0b' },
  UPCOMING: { label: 'Sắp khai giảng', tone: 'warning', dot: '#f59e0b' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', tone: 'warning', dot: '#f59e0b' },
  REJECTED: { label: 'Bị từ chối', tone: 'danger', dot: '#dc2626' },
}

// Màu badge cấp độ CEFR
export const LEVEL_COLOR = {
  A1: { bg: '#f0fdf4', text: '#15803d' },
  A2: { bg: '#f0fdf4', text: '#15803d' },
  B1: { bg: '#eff6ff', text: '#1d4ed8' },
  B2: { bg: '#eff6ff', text: '#1d4ed8' },
  C1: { bg: '#faf5ff', text: '#7c3aed' },
  C2: { bg: '#faf5ff', text: '#7c3aed' },
}

/**
 * Tên giảng viên thật: danh bạ /admin/users, rồi tên do backend trả về; không đoán tên theo id
 * @param {string} teacherName Tên trả về từ API
 * @param {number|string} teacherId ID của giảng viên
 * @param {Record<number|string, string>} userMap Danh bạ người dùng tải từ /admin/users
 */
export function formatTeacherName(teacherName, teacherId, userMap = {}) {
  if (teacherId && userMap[teacherId]) {
    return userMap[teacherId]
  }
  const raw = (teacherName || '').trim()
  const isPlaceholder = !raw || raw.startsWith('Người dùng #') || raw.startsWith('Giáo viên #') || raw.startsWith('User #')
  if (!isPlaceholder) return raw
  return teacherId ? `Giảng viên #${teacherId}` : 'Chưa phân công'
}

