/** Nhãn hiển thị của yêu cầu duyệt học liệu. */
export const RESOURCE_LABEL = {
  COURSE: "Khoá học",
  LESSON: "Bài giảng",
  GRAMMAR_LESSON: "Ngữ pháp",
  READING_PASSAGE: "Bài đọc",
  LISTENING_LESSON: "Bài nghe",
  PRONUNCIATION_LESSON: "Phát âm",
  WORD: "Từ vựng",
  TOPIC: "Chủ đề",
  EXAM: "Đề thi",
  AI_CONTENT: "Nội dung AI",
};

export const ACTION_META = {
  CREATE: { label: "Thêm mới", tone: "info" },
  UPDATE: { label: "Chỉnh sửa", tone: "warning" },
  PUBLISH: { label: "Xuất bản / ẩn", tone: "warning" },
  RESTORE: { label: "Khôi phục", tone: "info" },
  IMPORT: { label: "Nhập hàng loạt", tone: "info" },
  DELETE: { label: "Xoá", tone: "danger" },
};

export const STATUS_META = {
  PENDING: { label: "Chờ duyệt", tone: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "success" },
  REJECTED: { label: "Từ chối", tone: "danger" },
  SUPERSEDED: { label: "Đã thay bằng yêu cầu mới", tone: "neutral" },
  CANCELLED: { label: "Đã huỷ", tone: "neutral" },
};

/** Yêu cầu đang chờ mà vẫn còn lý do từ chối: giáo viên đã sửa và gửi lại sau lần bị từ chối. */
export const isResubmitted = (r) => Boolean(r?.resubmitted ?? (r?.status === 'PENDING' && r?.reviewNote))

/** Trang sửa học liệu theo loại; yêu cầu thêm mới mở bằng mã pending-<id>. */
const EDIT_ROUTE = {
  GRAMMAR_LESSON: '/app/hoc-lieu/ngu-phap',
  READING_PASSAGE: '/app/hoc-lieu/bai-doc',
  LISTENING_LESSON: '/app/hoc-lieu/bai-nghe',
  PRONUNCIATION_LESSON: '/app/hoc-lieu/phat-am',
  EXAM: '/app/hoc-lieu/bai-kiem-tra',
  WORD: '/app/hoc-lieu/tu-vung',
  COURSE: '/app/hoc-lieu/khoa-hoc',
}

/** Đường dẫn để giáo viên sửa lại yêu cầu bị từ chối, hoặc null nếu loại này không sửa lại được. */
export function resubmitRoute(r) {
  const base = EDIT_ROUTE[r?.resourceType]
  if (!base || r?.status !== 'REJECTED') return null
  if (r.action === 'CREATE' && r.payload && typeof r.payload === 'object' && !Array.isArray(r.payload))
    return `${base}/pending-${r.id}/chinh-sua`
  if (r.action === 'UPDATE' && r.resourceId) return `${base}/${r.resourceId}/chinh-sua`
  return null
}
