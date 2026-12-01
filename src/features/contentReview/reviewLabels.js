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
