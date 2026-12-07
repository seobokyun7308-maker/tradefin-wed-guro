import data from "@/data/buyers.json";

// 바이어 데이터를 읽는 곳(서버에서만). 5일차에 DB로 바꿀 때 아래 두 함수의 속만 바꾼다.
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

const buyers = data as Buyer[];

export async function getBuyers(): Promise<Buyer[]> {
  return buyers;
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  const key = id.toUpperCase();
  return buyers.find((b) => b.id === key) ?? null;
}
