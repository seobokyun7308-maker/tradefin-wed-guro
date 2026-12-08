"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { addReview } from "@/app/buyers/[id]/actions";
import Notice from "@/components/Notice";

export type ReviewState = { ok: boolean; message: string };

const INITIAL: ReviewState = { ok: false, message: "" };
const STATUSES = ["확인 필요", "확인 완료", "보류"];
const FIELD = "mt-1 block w-full rounded-lg border border-line bg-bg p-3 text-base text-ink";

// 확인 기록 입력 칸. 검사는 서버(addReview)가 한다 — 그래서 maxLength · required를 두지 않는다.
export default function ReviewForm({ buyerId }: { buyerId: string }) {
  const [state, formAction, pending] = useActionState(addReview, INITIAL);
  const [memo, setMemo] = useState("");
  const count = memo.trim().length;

  // 저장되면 메모 칸만 비운다(상태 · 별명은 남긴다).
  useEffect(() => {
    if (state.ok) setMemo("");
  }, [state]);

  // <form action>은 보낸 뒤 칸을 처음 값으로 되돌리므로 onSubmit으로 보낸다.
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="buyerId" value={buyerId} />

      <fieldset>
        <legend className="text-sm font-semibold text-ink">상태</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {STATUSES.map((s, i) => (
            <label
              key={s}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold text-ink has-checked:border-accent has-checked:text-accent"
            >
              <input type="radio" name="status" value={s} defaultChecked={i === 0} className="accent-accent" />
              {s}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="block text-sm font-semibold text-ink">
          메모
          <textarea
            name="memo"
            rows={3}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="예: 다음 주 입금 약속 — 전화로 확인"
            className={`${FIELD} font-normal`}
          />
        </label>
        <p className={`num mt-1 text-right text-sm ${count > 200 ? "font-semibold text-warn" : "text-muted"}`}>
          {count}/200
        </p>
      </div>

      <label className="block text-sm font-semibold text-ink">
        확인한 사람(별명)
        <input
          type="text"
          name="reviewer"
          autoComplete="off"
          placeholder="실명 대신 별명"
          className={`${FIELD} min-h-11 font-normal`}
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "저장 중…" : "기록 남기기"}
      </button>

      {state.message && !pending ? <Notice tone={state.ok ? "ok" : "warn"} title={state.message} /> : null}
    </form>
  );
}
