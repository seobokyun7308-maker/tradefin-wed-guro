import type { Metadata } from "next";
import LiveBoard, { type LiveItem } from "@/components/LiveBoard";
import PageHeader from "@/components/PageHeader";
import { kst } from "@/lib/format";
import { getRecentReviews, statusBadgeClass } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "상황판" };

// 최신 기록 10건. DB를 못 읽으면 null — 상황판은 마지막 내용을 지키며 다시 시도한다.
async function readItems(): Promise<LiveItem[] | null> {
  try {
    const reviews = await getRecentReviews(10);
    return reviews.map((r) => ({
      id: r.id,
      buyerId: r.buyerId,
      buyerName: r.buyer.name,
      status: r.status,
      badgeClass: statusBadgeClass(r.status),
      memo: r.memo,
      reviewer: r.reviewer,
      time: kst(r.createdAt),
    }));
  } catch {
    return null;
  }
}

export default async function Page() {
  const items = await readItems();
  return (
    <div>
      <PageHeader title="실시간 상황판" line="누군가 확인 기록을 남기면 새로 고치지 않아도 여기에 뜹니다." />
      <LiveBoard items={items} checkedAt={kst(new Date(), true)} />
    </div>
  );
}
