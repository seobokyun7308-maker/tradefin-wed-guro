import type { Buyer } from "@/lib/buyers";
import { db } from "@/lib/db";
import { int, pct, usd } from "@/lib/format";

// 부도 탐정 게임 — 문제 내기 · 순위 읽기(서버에서만).
export const QUESTION_COUNT = 10;

export type Clue = { label: string; value: string };
export type Question = [Clue[], Clue[]];
export type Reveal = { id: string; name: string; risk: string };

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 한 바이어는 한 번만 나온다. 짝수 문제는 S등급과, 홀수 문제는 S가 아닌 곳끼리 견준다(더 어렵다).
// 위험 점수 차이가 1%p보다 작으면 짝으로 쓰지 않는다.
export function makePairs(buyers: Buyer[]): string[] {
  const used = new Set<string>();
  const pool = shuffle(buyers.filter((b) => b.openArUsd > 0));
  const risky = pool.filter((b) => b.grade !== "S");
  const pairs: string[] = [];
  for (const first of risky) {
    if (pairs.length === QUESTION_COUNT) break;
    if (used.has(first.id)) continue;
    const fits = (b: Buyer) => b.id !== first.id && !used.has(b.id) && Math.abs(b.pd30d - first.pd30d) >= 0.01;
    const hard = pairs.length % 2 === 1;
    const second = pool.find((b) => fits(b) && (b.grade !== "S") === hard) ?? pool.find(fits);
    if (!second) continue;
    used.add(first.id).add(second.id);
    pairs.push(shuffle([first.id, second.id]).join("|"));
  }
  return shuffle(pairs);
}

// 고르기 전에 보여 줄 단서 — 이름 · 위험 점수 · 등급은 넣지 않는다.
export function cluesOf(b: Buyer): Clue[] {
  return [
    { label: "나라", value: b.countryKo },
    { label: "업종", value: b.industry },
    { label: "결제방식", value: b.paymentMethod },
    { label: "결제기간", value: `${int(b.termsDays)}일` },
    { label: "채권", value: usd(b.openArUsd) },
    { label: "연체", value: usd(b.overdueUsd) },
    { label: "평균 지연", value: b.avgDaysLate12m === null ? "—" : `${b.avgDaysLate12m.toFixed(1)}일` },
  ];
}

export function revealOf(b: Buyer): Reveal {
  return { id: b.id, name: b.name, risk: pct(b.pd30d) };
}

export async function getRanking(take = 10) {
  return db().gameRound.findMany({
    where: { finishedAt: { not: null } },
    orderBy: [{ score: "desc" }, { seconds: "asc" }, { finishedAt: "asc" }],
    take,
    select: { id: true, nickname: true, score: true, seconds: true },
  });
}
