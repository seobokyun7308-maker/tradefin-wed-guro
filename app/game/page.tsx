import type { Metadata } from "next";
import DetectiveGame from "@/components/DetectiveGame";
import PageHeader from "@/components/PageHeader";
import { int } from "@/lib/format";
import { getRanking, QUESTION_COUNT } from "@/lib/game";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "탐정 게임" };

export default async function Page() {
  const ranking = await getRanking(10);
  return (
    <div className="space-y-8">
      <PageHeader
        title="부도 탐정 게임"
        asof="2026-09-30 · (가상) 합성 데이터"
        line="두 바이어의 단서를 보고 위험 점수가 더 높은 쪽을 고르세요. 단서는 짐작할 이유일 뿐, 원인은 아닙니다."
      />

      <DetectiveGame />

      <section aria-labelledby="ranking">
        <h2 id="ranking" className="mb-3 text-lg font-bold text-ink">
          순위표 상위 10
        </h2>
        {ranking.length > 0 ? (
          <ol className="divide-y divide-line border-y border-line">
            {ranking.map((r, i) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <span className="text-ink">
                  <span className="num mr-2 font-bold">{i + 1}위</span>
                  {r.nickname}
                </span>
                <span className="num text-right text-ink">
                  <span className="font-semibold">{`${int(r.score)}/${QUESTION_COUNT}`}</span>
                  <span className="ml-2 text-sm text-muted">{`${int(r.seconds)}초`}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-muted">아직 순위가 없습니다 — 첫 탐정이 되어 보세요</p>
        )}
      </section>
    </div>
  );
}
