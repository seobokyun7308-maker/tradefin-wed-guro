"use server";

import { revalidatePath } from "next/cache";
import { getBuyer, getBuyers } from "@/lib/buyers";
import { db } from "@/lib/db";
import { cluesOf, makePairs, QUESTION_COUNT, revealOf, type Question, type Reveal } from "@/lib/game";

type Fail = { ok: false; message: string };
type Started = { ok: true; roundId: string; questions: Question[] };
type Answered = { ok: true; correct: boolean; pick: number; reveal: [Reveal, Reveal]; score: number; done: boolean };

const RETRY = "잠시 뒤 다시 눌러 주세요";

export async function startGame(input: string): Promise<Started | Fail> {
  const nickname = String(input ?? "").trim();
  if (!nickname) return { ok: false, message: "별명을 적어 주세요" };
  if (nickname.length > 20) return { ok: false, message: "별명은 20자 이내로 적어 주세요" };

  try {
    const buyers = await getBuyers();
    const byId = new Map(buyers.map((b) => [b.id, b]));
    const pairs = makePairs(buyers);
    if (pairs.length < QUESTION_COUNT) return { ok: false, message: "문제를 만들 바이어가 모자랍니다" };
    const questions = pairs.map((p) => p.split("|").map((id) => cluesOf(byId.get(id)!)) as Question);
    const round = await db().gameRound.create({ data: { nickname, pairs, answers: [], createdAt: new Date() } });
    return { ok: true, roundId: round.id, questions };
  } catch {
    return { ok: false, message: `시작하지 못했습니다 — ${RETRY}` };
  }
}

// 한 문제 채점. 정답은 여기(서버)에서만 안다. 이미 답한 문제는 처음 고른 답으로 다시 알려 준다.
export async function answerQuestion(roundId: string, step: number, pick: number): Promise<Answered | Fail> {
  if (typeof roundId !== "string" || !Number.isInteger(step) || step < 0 || (pick !== 0 && pick !== 1)) {
    return { ok: false, message: "잘못된 답입니다" };
  }

  try {
    const round = await db().gameRound.findUnique({ where: { id: roundId } });
    if (!round || step >= round.pairs.length || step > round.answers.length) {
      return { ok: false, message: "문제를 찾을 수 없습니다 — 새로 시작해 주세요" };
    }

    const [idA, idB] = round.pairs[step].split("|");
    const [a, b] = await Promise.all([getBuyer(idA), getBuyer(idB)]);
    if (!a || !b) return { ok: false, message: "바이어를 찾을 수 없습니다" };

    const truth = a.pd30d > b.pd30d ? 0 : 1;
    const isNew = step === round.answers.length;
    const finalPick = isNew ? pick : Number(round.answers[step]);
    const correct = finalPick === truth;
    const done = step === round.pairs.length - 1;
    let score = round.score;

    if (isNew) {
      const now = new Date();
      // answers가 읽은 그대로일 때만 쓴다 — 같은 문제가 두 번 채점되지 않게.
      const saved = await db().gameRound.updateMany({
        where: { id: roundId, answers: { equals: round.answers } },
        data: {
          answers: { push: String(pick) },
          score: { increment: correct ? 1 : 0 },
          ...(done
            ? { finishedAt: now, seconds: Math.max(0, Math.round((now.getTime() - round.createdAt.getTime()) / 1000)) }
            : {}),
        },
      });
      if (saved.count === 0) return { ok: false, message: `답을 저장하지 못했습니다 — ${RETRY}` };
      score += correct ? 1 : 0;
      if (done) revalidatePath("/game");
    }

    return { ok: true, correct, pick: finalPick, reveal: [revealOf(a), revealOf(b)], score, done };
  } catch {
    return { ok: false, message: `답을 저장하지 못했습니다 — ${RETRY}` };
  }
}
