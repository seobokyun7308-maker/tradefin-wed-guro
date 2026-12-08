import { db } from "@/lib/db";

// 바이어 데이터를 DB에서 읽는 곳(서버에서만).
export type Grade = "S" | "A" | "B" | "C";

export type Buyer = {
  id: string;
  name: string;
  countryCode: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  termsDays: number;
  openArUsd: number;
  overdueUsd: number;
  /** 0–1 · 받을 돈이 없으면 null */
  pctAr31p: number | null;
  oldestOpenDays: number;
  /** 최근 1년 외상 거래가 없으면 null */
  avgDaysLate12m: number | null;
  /** 0–1 */
  pd30d: number;
  grade: Grade;
  signals: string[];
};

// DB의 grade 칸은 글자(string)라 Buyer 형으로 맞춘다.
export async function getBuyers(): Promise<Buyer[]> {
  return (await db().buyer.findMany({ orderBy: { id: "asc" } })) as Buyer[];
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  return (await db().buyer.findUnique({ where: { id: id.toUpperCase() } })) as Buyer | null;
}
