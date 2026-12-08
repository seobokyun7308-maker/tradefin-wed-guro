import "dotenv/config";
import buyers from "../data/buyers.json";
import { db } from "../lib/db";

// 처음 데이터 — 바이어를 DB에 넣는다. 이미 있는 id는 건너뛰므로 여러 번 실행해도 같다.
async function main() {
  const data = buyers.map((b) => ({
    id: b.id,
    name: b.name,
    countryCode: b.countryCode,
    countryKo: b.countryKo,
    region: b.region,
    industry: b.industry,
    paymentMethod: b.paymentMethod,
    termsDays: b.termsDays,
    openArUsd: b.openArUsd,
    overdueUsd: b.overdueUsd,
    pctAr31p: b.pctAr31p,
    oldestOpenDays: b.oldestOpenDays,
    avgDaysLate12m: b.avgDaysLate12m,
    pd30d: b.pd30d,
    grade: b.grade,
    signals: b.signals,
  }));

  const created = await db().buyer.createMany({ data, skipDuplicates: true });

  // 넣은 뒤 DB에서 다시 센다.
  const total = await db().buyer.count();
  const groups = await db().buyer.groupBy({ by: ["grade"], _count: { _all: true } });
  const reviews = await db().review.count();
  const n = (grade: string) => groups.find((g) => g.grade === grade)?._count._all ?? 0;

  console.log(`새로 넣음 ${created.count}행 · 이미 있던 행 ${data.length - created.count}행`);
  console.log(`Buyer ${total}행 (S ${n("S")} · A ${n("A")} · B ${n("B")} · C ${n("C")})`);
  console.log(`Review ${reviews}행`);

  await db().$disconnect();
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
