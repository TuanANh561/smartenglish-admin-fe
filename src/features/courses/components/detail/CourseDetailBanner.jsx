import { BookOpen, Lock, Pencil, Star, Upload, User } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { formatNumber } from '@/lib/utils'

/**
 * Banner Chi Tiết Khóa Học (Header Banner)
 */
export default function CourseDetailBanner({
  course,
  creator,
  canManage,
  onEdit,
  onTogglePublish,
}) {
  if (!course) return null

  return (
    <Card className="p-6 border border-line overflow-hidden shadow-sm">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: Thumbnail & Badges */}
        <div className="flex flex-col sm:flex-row gap-5 flex-1">
          <div className="relative h-36 w-full sm:w-56 shrink-0 overflow-hidden rounded-xl border border-line bg-slate-100 shadow-xs">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="h-full w-full object-cover"
              onError={(e) => {
                e.target.src =
                  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&auto=format&fit=crop&q=80'
              }}
            />
            <div className="absolute bottom-2 left-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {course.statusLabel}
              </span>
            </div>
          </div>

          {/* Course Title & Meta */}
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-brand-600 border border-blue-100">
                {course.levelLabel || course.level}
              </span>

            </div>

            <h2 className="text-2xl font-bold text-navy-700 leading-tight">
              {course.title}
            </h2>

            <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <BookOpen size={14} /> Thể loại: <strong>{course.categoryLabel || course.category}</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <User size={14} /> Người tạo:{' '}
                <strong
                  className={
                    course.authorName === 'Hệ thống' || course.createdBy === 1
                      ? 'text-brand-600 font-bold'
                      : 'text-navy-700'
                  }
                >
                  {course.authorName === 'Hệ thống' || course.createdBy === 1
                    ? 'Hệ thống'
                    : creator?.name || course.authorName}
                </strong>
                {creator?.email ? <span className="text-ink-muted">({creator.email})</span> : null}
              </span>
            </div>

            {/* Quick KPI Stats Chips */}
            <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-line text-xs">
              <div>
                <span className="text-[11px] text-ink-muted block">Học viên</span>
                <strong className="text-base text-navy-700">
                  {formatNumber(course.studentCount)}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-ink-muted block">Đánh giá</span>
                <strong className="text-base text-amber-500 flex items-center gap-1">
                  {course.rating != null ? (
                    <>
                      {course.rating} <Star size={13} fill="#f59e0b" />
                    </>
                  ) : (
                    <span className="text-navy-700 font-semibold">—</span>
                  )}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-ink-muted block">Thời lượng</span>
                <strong className="text-base text-navy-700">
                  {course.durationHours || (course.estimatedHours != null ? `${course.estimatedHours} giờ` : '—')}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right Action Buttons */}
        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            {onEdit && (
              <Button
                variant="secondary"
                icon={Pencil}
                onClick={onEdit}
                size="sm"
              >
                Chỉnh sửa
              </Button>
            )}
            <Button
              variant="primary"
              icon={Upload}
              onClick={onTogglePublish}
              size="sm"
            >
              {course.status === 'published' || course.isPublished ? 'Tạm ẩn' : 'Xuất bản'}
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
