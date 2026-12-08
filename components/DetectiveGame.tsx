"use client";

import { useState, type FormEvent } from "react";
import { answerQuestion, startGame } from "@/app/game/actions";
import Notice from "@/components/Notice";
import type { Question, Reveal } from "@/lib/game";

type Round = { id: string; questions: Question[] };
type Result = { correct: boolean; pick: number; reveal: [Reveal, Reveal]; done: boolean };

const SIDES = ["바이어 가", "바이어 나"];
const BUTTON =
  "inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-white disabled:opacity-60";

// 화면 움직임만 맡는다 — 정답과 채점은 서버(app/game/actions.ts)에 있다.
export default function DetectiveGame() {
  const [nickname, setNickname] = useState("");
  const [round, setRound] = useState<Round | null>(null);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await work();
    } catch {
      setMessage("연결이 끊겼습니다 — 잠시 뒤 다시 눌러 주세요");
    } finally {
      setBusy(false);
    }
  }

  function start(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const res = await startGame(nickname);
      if (!res.ok) return setMessage(res.message);
      setRound({ id: res.roundId, questions: res.questions });
      setStep(0);
      setScore(0);
      setResult(null);
      setFinished(false);
    });
  }

  function choose(pick: number) {
    if (!round || result || busy) return;
    void run(async () => {
      const res = await answerQuestion(round.id, step, pick);
      if (!res.ok) return setMessage(res.message);
      setScore(res.score);
      setResult(res);
    });
  }

  function next() {
    if (result?.done) return setFinished(true);
    setResult(null);
    setStep(step + 1);
  }

  const warning = message ? <Notice tone="warn" title={message} /> : null;

  if (!round || finished) {
    return (
      <section aria-label="게임 시작" className="space-y-4">
        {round && finished ? (
          <Notice tone="ok" title={`수사 끝 — ${round.questions.length}문제 중 ${score}문제를 맞혔습니다`}>
            아래 순위표에서 내 별명을 찾아보세요.
          </Notice>
        ) : null}
        <form onSubmit={start} className="space-y-4">
          <label className="block text-sm font-semibold text-ink">
            탐정 별명
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoComplete="off"
              placeholder="실명 대신 별명"
              className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-bg p-3 text-base font-normal text-ink"
            />
          </label>
          <button type="submit" disabled={busy} className={BUTTON}>
            {busy ? "문제 준비 중…" : finished ? "한 판 더" : "수사 시작"}
          </button>
        </form>
        {warning}
      </section>
    );
  }

  return (
    <section aria-label="문제" className="space-y-4">
      <p className="flex justify-between text-sm font-semibold text-ink">
        <span className="num">{`문제 ${step + 1}/${round.questions.length}`}</span>
        <span className="num">{`맞힌 수 ${score}`}</span>
      </p>
      <h2 className="text-lg font-bold text-ink">어느 쪽이 더 위험할까요?</h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {round.questions[step].map((clues, i) => {
          const revealed = result?.reveal[i];
          const isAnswer = result ? (result.correct ? result.pick === i : result.pick !== i) : false;
          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              disabled={busy || result !== null}
              className={`rounded-lg border-2 p-4 text-left ${
                isAnswer ? "border-warn bg-surface" : "border-line bg-bg enabled:hover:border-accent"
              }`}
            >
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-ink">{SIDES[i]}</span>
                <span className="text-sm font-semibold">
                  {result?.pick === i ? <span className="text-accent">내 선택</span> : null}
                  {isAnswer ? <span className="ml-2 text-warn">더 위험</span> : null}
                </span>
              </span>
              {clues.map((c) => (
                <span key={c.label} className="mt-1 flex justify-between gap-3 text-sm">
                  <span className="shrink-0 text-muted">{c.label}</span>
                  <span className="text-right tabular-nums text-ink">{c.value}</span>
                </span>
              ))}
              {revealed ? (
                <span className="mt-3 block border-t border-line pt-2 text-sm text-ink">
                  {`${revealed.id} · ${revealed.name}`}
                  <span className="num block font-semibold">{`위험 점수 ${revealed.risk}`}</span>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {result ? (
        <>
          <Notice
            tone={result.correct ? "ok" : "warn"}
            title={result.correct ? "정답입니다" : `아쉽습니다 — ${SIDES[1 - result.pick]} 쪽이 더 위험합니다`}
          />
          <button type="button" onClick={next} className={BUTTON}>
            {result.done ? "결과 보기" : "다음 문제"}
          </button>
        </>
      ) : busy ? (
        <p className="text-sm text-muted">채점 중…</p>
      ) : null}
      {warning}
    </section>
  );
}
