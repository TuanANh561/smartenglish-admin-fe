import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Select from "@/components/ui/Select";
import Tabs from "@/components/ui/Tabs";
import { SkeletonText } from "@/components/ui/Skeleton";
import { useAuthStore } from "@/store/authStore";
import { fetchContentReviews } from "./contentReviewApi";
import AiReviewsPanel from "./AiReviewsPanel";
import ClassReviewsPanel from "./ClassReviewsPanel";
import {
  ACTION_META,
  RESOURCE_LABEL,
  STATUS_META,
  isResubmitted,
} from "./reviewLabels";

const STATUS_TABS = [
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "ALL", label: "Tất cả" },
];

const timeAgo = (value) =>
  value
    ? formatDistanceToNow(new Date(value), { addSuffix: true, locale: vi })
    : "";

function ContentReviewPage() {
  const role = String(useAuthStore((s) => s.user?.role) || "").toLowerCase();
  const isAdmin = role === "admin" || role === "super_admin";
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get("type") || "";
  const setType = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("type", value);
    else next.delete("type");
    setSearchParams(next, { replace: true });
    setPage(0);
  };
  const [area, setArea] = useState("content");
  const [status, setStatus] = useState("PENDING");
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  // Khoá học mới mở cây bài học thật; mọi yêu cầu khác mở trang chi tiết yêu cầu
  const openRequest = (r) =>
    r.status === "PENDING" &&
    r.action === "CREATE" &&
    r.resourceType === "COURSE"
      ? navigate(`/app/hoc-lieu/khoa-hoc/pending-${r.id}`)
      : navigate(`/app/duyet-noi-dung/${r.id}`);

  const listQuery = useQuery({
    queryKey: ["content-reviews", { status, type, page }],
    queryFn: () => fetchContentReviews({ status, type, page }),
  });
  const items = listQuery.data?.items ?? [];
  const totalPages = listQuery.data?.totalPages ?? 0;

  return (
    <div className="flex flex-col gap-5 p-6">
      {isAdmin && (
        <div className="flex gap-2">
          {[
            ["content", "Học liệu"],
            ["classes", "Lớp học"],
            ["ai", "Nội dung AI"],
          ].map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={area === value ? "primary" : "secondary"}
              onClick={() => setArea(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      {area === "classes" ? (
        <ClassReviewsPanel />
      ) : area === "ai" ? (
        <AiReviewsPanel />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              tabs={STATUS_TABS}
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
            />
            <Select
              size="sm"
              containerClassName="w-48"
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={[
                { value: "", label: "Tất cả loại học liệu" },
                ...Object.entries(RESOURCE_LABEL).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
          </div>

          <Card className="p-0">
            {listQuery.isLoading ? (
              <div className="p-5">
                <SkeletonText lines={6} />
              </div>
            ) : listQuery.isError ? (
              <ErrorState error={listQuery.error} onRetry={listQuery.refetch} />
            ) : items.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title={
                  status === "PENDING"
                    ? "Không có yêu cầu nào đang chờ duyệt"
                    : "Chưa có yêu cầu"
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase tracking-wide whitespace-nowrap text-ink-muted">
                      <th className="px-5 py-3 font-medium">Nội dung</th>
                      <th className="px-3 py-3 font-medium">Thao tác</th>
                      {isAdmin && (
                        <th className="px-3 py-3 font-medium">Giáo viên</th>
                      )}
                      <th className="px-3 py-3 font-medium">Cập nhật</th>
                      <th className="px-3 py-3 font-medium">Trạng thái</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((r) => {
                      const action = ACTION_META[r.action] ?? {
                        label: r.action,
                        tone: "neutral",
                      };
                      const st = STATUS_META[r.status] ?? {
                        label: r.status,
                        tone: "neutral",
                      };
                      return (
                        <tr
                          key={r.id}
                          className="border-b border-line last:border-0 hover:bg-canvas"
                        >
                          <td className="min-w-[240px] px-5 py-3">
                            <p className="font-medium text-ink">
                              {r.title || "Chưa có tiêu đề"}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {RESOURCE_LABEL[r.resourceType] ?? r.resourceType}
                              {isResubmitted(r)
                                ? ` · gửi lại lần ${r.revision}`
                                : r.revision > 1
                                  ? ` · đã sửa ${r.revision} lần`
                                  : ""}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <Badge tone={action.tone}>{action.label}</Badge>
                          </td>
                          {isAdmin && (
                            <td className="px-3 py-3 text-ink">
                              {r.requestedByEmail || "—"}
                            </td>
                          )}
                          <td className="whitespace-nowrap px-3 py-3 text-ink-muted">
                            {timeAgo(r.updatedAt)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <Badge tone={st.tone}>{st.label}</Badge>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => openRequest(r)}
                            >
                              {isAdmin && r.status === "PENDING"
                                ? "Xem và duyệt"
                                : !isAdmin && r.status === "REJECTED"
                                  ? "Xem và sửa"
                                  : "Xem"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-3 text-sm text-ink-muted">
              <span>
                Trang {page + 1}/{totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Trước
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ContentReviewPage;
