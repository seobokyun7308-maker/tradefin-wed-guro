import type { Metadata } from "next";
import Link from "next/link";
import BarRow from "@/components/BarRow";
import DataTable, { type Column } from "@/components/DataTable";
import GradeBadge from "@/components/GradeBadge";
import KpiCard from "@/components/KpiCard";
import PageHeader from "@/components/PageHeader";
import { getBuyers, type Buyer } from "@/lib/buyers";
import { int, pct, usd } from "@/lib/format";
import { byRegion, filterByGrade, gradeCounts, isGrade, kpis, topRisk } from "@/lib/metrics";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "바이어" };

const LIST_COLUMNS: Column[] = [
  { key: "buyer", label: "바이어" },
  { key: "country", label: "나라" },
  { key: "grade", label: "등급" },
  { key: "risk", label: "위험 점수", align: "right" },
  { key: "ar", label: "채권", align: "right" },
  { key: "overdue", label: "연체", align: "right" },
];

const TOP_COLUMNS: Column[] = [...LIST_COLUMNS, { key: "signal", label: "첫 신호" }];

function buyerRow(b: Buyer, rank?: number) {
  return {
    buyer: (
      <>
        <Link href={`/buyers/${b.id}`} className="flex min-h-11 items-center text-accent hover:underline">
          {rank ? `${rank}. ${b.name}` : b.name}
        </Link>
        <span className="block text-xs font-normal text-muted">{b.id}</span>
      </>
    ),
    country: b.countryKo,
    grade: <GradeBadge grade={b.grade} />,
    risk: pct(b.pd30d),
    ar: usd(b.openArUsd),
    overdue: usd(b.overdueUsd),
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ grade?: string | string[] }> }) {
  const { grade } = await searchParams;
  const selected = isGrade(grade) ? grade : null;

  const buyers = await getBuyers();
  const k = kpis(buyers);
  const regions = byRegion(buyers);
  const maxAr = Math.max(0, ...regions.map((r) => r.ar));
  const maxShareC = Math.max(0, ...regions.map((r) => r.shareC ?? 0));
  const list = filterByGrade(buyers, selected);

  const chips = [
    { grade: null, href: "/buyers", label: "전체", count: k.countAll },
    ...gradeCounts(buyers).map((g) => ({
      grade: g.grade,
      href: `/buyers?grade=${g.grade}`,
      label: g.grade,
      count: g.count,
    })),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`바이어 ${int(k.countAll)}곳`}
        asof="2026-09-30 · (가상) 합성 데이터"
        line="위험 점수는 판단을 돕는 값이고, 결정은 사람이 합니다."
      />

      <section aria-label="요약 숫자" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="위험 바이어(C등급)" value={`${int(k.countC)}곳`} />
        <KpiCard label="C등급 채권" value={usd(k.arC)} sub={`전체의 ${pct(k.shareC)}`} />
        <KpiCard label="전체 채권" value={usd(k.arAll)} sub={`${int(k.countAll)}곳`} />
        <KpiCard label="연체 금액" value={usd(k.overdue)} sub={`${int(k.countOverdue)}곳`} />
      </section>

      <section aria-labelledby="top-risk">
        <h2 id="top-risk" className="mb-3 text-lg font-bold text-ink">
          위험 상위 10
        </h2>
        <DataTable
          columns={TOP_COLUMNS}
          rows={topRisk(buyers).map((b, i) => ({ ...buyerRow(b, i + 1), signal: b.signals[0] ?? "—" }))}
        />
      </section>

      <section aria-labelledby="by-region">
        <h2 id="by-region" className="mb-3 text-lg font-bold text-ink">
          지역별 채권
        </h2>
        <ul className="space-y-2">
          {regions.map((r) => (
            <li key={r.region}>
              <BarRow
                label={r.region}
                value={r.ar}
                max={maxAr}
                display={usd(r.ar)}
                strong={maxShareC > 0 && r.shareC === maxShareC}
              />
              <p className="text-xs text-muted">
                C등급 <span className="num">{usd(r.arC)}</span> · <span className="num">{pct(r.shareC)}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all-buyers">
        <h2 id="all-buyers" className="mb-3 text-lg font-bold text-ink">
          전체 목록
        </h2>
        <nav aria-label="등급으로 거르기" className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const current = c.grade === selected;
            return (
              <Link
                key={c.label}
                href={c.href}
                scroll={false}
                aria-current={current ? "page" : undefined}
                className={`num inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold ${
                  current ? "border-accent bg-accent text-white" : "border-line bg-bg text-ink hover:bg-surface"
                }`}
              >
                {`${c.label} ${int(c.count)}`}
              </Link>
            );
          })}
        </nav>
        <p className="my-3 text-sm text-muted">
          {selected ? `${selected}등급 ${int(list.length)}곳` : `전체 ${int(list.length)}곳`}
        </p>
        <DataTable columns={LIST_COLUMNS} rows={list.map((b) => buyerRow(b))} />
      </section>
    </div>
  );
}
