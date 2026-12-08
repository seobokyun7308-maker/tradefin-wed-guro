import { db } from "@/lib/db";

// 확인 기록을 DB에서 읽는 곳(서버에서만). 최신이 위.

/** 상태 배지 색 — 언제나 상태 글자와 함께 쓴다. */
const STATUS_STYLE: Record<string, string> = {
  "확인 필요": "border-warn text-warn",
  "확인 완료": "border-accent text-accent",
  보류: "border-muted text-muted",
};

export function statusBadgeClass(status: string): string {
  return `inline-flex shrink-0 items-center rounded border px-1.5 text-sm font-semibold ${STATUS_STYLE[status] ?? "border-line text-muted"}`;
}

export async function getReviews(buyerId: string, take = 20) {
  return db().review.findMany({
    where: { buyerId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
  });
}

export async function getRecentReviews(take = 5) {
  return db().review.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    include: { buyer: { select: { name: true } } },
  });
}
