import type { Buyer, Grade } from "@/lib/buyers";

// 계산만 하는 순수 함수들. 화면 글자는 만들지 않는다. 등급은 데이터의 grade 칸 그대로 쓴다.
export const GRADES: readonly Grade[] = ["S", "A", "B", "C"];

export function isGrade(value: unknown): value is Grade {
  return GRADES.some((g) => g === value);
}

function sumBy(buyers: Buyer[], pick: (b: Buyer) => number): number {
  return buyers.reduce((sum, b) => sum + pick(b), 0);
}

function ratio(part: number, whole: number): number | null {
  return whole > 0 ? part / whole : null;
}

// 위험 점수 큰 순, 같으면 id 순. 원본 배열은 바꾸지 않는다.
function sortByRisk(buyers: Buyer[]): Buyer[] {
  return [...buyers].sort((a, b) => b.pd30d - a.pd30d || (a.id < b.id ? -1 : 1));
}

export function kpis(buyers: Buyer[]) {
  const gradeC = buyers.filter((b) => b.grade === "C");
  const arC = sumBy(gradeC, (b) => b.openArUsd);
  const arAll = sumBy(buyers, (b) => b.openArUsd);
  return {
    countC: gradeC.length,
    arC,
    shareC: ratio(arC, arAll),
    arAll,
    countAll: buyers.length,
    overdue: sumBy(buyers, (b) => b.overdueUsd),
    countOverdue: buyers.filter((b) => b.overdueUsd > 0).length,
  };
}

export function gradeCounts(buyers: Buyer[]): { grade: Grade; count: number }[] {
  return GRADES.map((grade) => ({ grade, count: buyers.filter((b) => b.grade === grade).length }));
}

export function topRisk(buyers: Buyer[], n = 10): Buyer[] {
  return sortByRisk(buyers).slice(0, n);
}

export function byRegion(buyers: Buyer[]) {
  const regions = [...new Set(buyers.map((b) => b.region))];
  return regions
    .map((region) => {
      const inRegion = buyers.filter((b) => b.region === region);
      const ar = sumBy(inRegion, (b) => b.openArUsd);
      const arC = sumBy(
        inRegion.filter((b) => b.grade === "C"),
        (b) => b.openArUsd,
      );
      return { region, count: inRegion.length, ar, arC, shareC: ratio(arC, ar) };
    })
    .sort((a, b) => b.ar - a.ar);
}

export function filterByGrade(buyers: Buyer[], grade: unknown): Buyer[] {
  return sortByRisk(isGrade(grade) ? buyers.filter((b) => b.grade === grade) : buyers);
}
