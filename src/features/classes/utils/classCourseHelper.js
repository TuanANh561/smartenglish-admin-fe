/**
 * Danh sách khóa học (giáo trình) gắn với lớp. Nguồn duy nhất là `courseIds` do teacher-service trả về;
 * lớp cũ chưa có `courseIds` thì dùng `courseId` đơn lẻ.
 */
export function getClassCourseIds(cls) {
  const ids = Array.isArray(cls?.courseIds) ? cls.courseIds : cls?.courseId ? [cls.courseId] : []
  return Array.from(new Set(ids.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
}

/** Khóa học của lớp kèm thông tin đầy đủ (lấy từ danh sách khóa học đã tải). */
export function getHydratedCoursesForClass(cls, allCourses = []) {
  const byId = new Map((allCourses || []).filter((c) => c?.id).map((c) => [Number(c.id), c]))
  return getClassCourseIds(cls).map(
    (id) =>
      byId.get(id) || {
        id,
        title: id === Number(cls?.courseId) && cls?.courseTitle ? cls.courseTitle : `Khóa học #${id}`,
        lessonCount: 0,
      },
  )
}

/** Payload cập nhật lớp khi chỉ đổi danh sách khóa học. */
export function buildCourseUpdatePayload(cls, courseIds, allCourses = []) {
  const primary = (allCourses || []).find((c) => Number(c.id) === Number(courseIds[0]))
  return {
    name: cls.name,
    courseIds,
    courseId: courseIds[0] ?? null,
    courseTitle: primary ? primary.title || primary.titleVi || null : null,
  }
}
