"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Notice from "@/components/Notice";

export type LiveItem = {
  id: number;
  buyerId: string;
  buyerName: string;
  status: string;
  badgeClass: string;
  memo: string;
  reviewer: string;
  time: string;
};

const EVERY_MS = 5000;

function newestId(items: LiveItem[]): number {
  return Math.max(0, ...items.map((i) => i.id));
}

// '딩동' — 파일 없이 브라우저가 만드는 두 음.
function dingDong(ctx: AudioContext) {
  [880, 660].forEach((hz, i) => {
    const at = ctx.currentTime + i * 0.35;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.3, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.6);
  });
}

export default function LiveBoard({ items, checkedAt }: { items: LiveItem[] | null; checkedAt: string }) {
  const router = useRouter();
  const [shown, setShown] = useState<LiveItem[]>(items ?? []);
  const [shownAt, setShownAt] = useState(items ? checkedAt : "—");
  // 이 번호보다 큰 기록이 '새 기록'이다.
  const [newAfter, setNewAfter] = useState(() => (items ? newestId(items) : Infinity));
  const lastId = useRef<number | null>(items ? newestId(items) : null);

  const audio = useRef<AudioContext | null>(null);
  const soundOn = useRef(false);
  const [sound, setSound] = useState<"off" | "on" | "fail">("off");

  // 5초마다 서버에서 다시 읽는다. 다른 탭을 보거나 인터넷이 끊기면 쉰다.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && navigator.onLine) router.refresh();
    };
    const timer = setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  // 새로 읽은 내용을 보여 주고, 새 기록이면 표시하고 소리를 낸다.
  useEffect(() => {
    if (!items) return;
    setShown(items);
    setShownAt(checkedAt);
    const newest = newestId(items);
    const before = lastId.current;
    if (before !== null && newest > before) {
      setNewAfter(before);
      if (soundOn.current && audio.current) {
        try {
          dingDong(audio.current);
        } catch {
          // 소리가 안 나도 화면은 그대로 동작한다.
        }
      }
    }
    lastId.current = Math.max(before ?? 0, newest);
  }, [items, checkedAt]);

  // 쪽을 떠나면 소리 장치를 닫는다.
  useEffect(() => {
    return () => {
      void audio.current?.close().catch(() => {});
      audio.current = null;
      soundOn.current = false;
    };
  }, []);

  async function toggleSound() {
    if (soundOn.current) {
      soundOn.current = false;
      setSound("off");
      return;
    }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      dingDong(audio.current);
      soundOn.current = true;
      setSound("on");
    } catch {
      setSound("fail");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          마지막 확인 <span className="num">{shownAt}</span>
        </p>
        <button
          type="button"
          onClick={toggleSound}
          className={`inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold ${
            sound === "on" ? "border-line bg-bg text-ink" : "border-accent bg-accent text-white"
          }`}
        >
          {sound === "on" ? "소리 끄기" : "소리 켜기"}
        </button>
      </div>

      {sound === "fail" ? <Notice tone="warn" title="이 브라우저에서는 소리를 낼 수 없습니다 — 화면은 그대로 동작합니다" /> : null}
      {items ? null : <Notice tone="warn" title="기록을 읽지 못했습니다 — 잠시 뒤 저절로 다시 시도합니다" />}

      {shown.length > 0 ? (
        <ul className="space-y-3">
          {shown.map((r) => {
            const isNew = r.id > newAfter;
            return (
              <li
                key={r.id}
                className={`space-y-1 rounded-lg border-2 p-4 ${isNew ? "border-accent bg-surface" : "border-line bg-bg"}`}
              >
                <Link href={`/buyers/${r.buyerId}`} className="flex min-h-11 items-center text-accent hover:underline">
                  {`${r.buyerId} · ${r.buyerName}`}
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={r.badgeClass}>{r.status}</span>
                  {isNew ? <span className="rounded bg-accent px-1.5 text-sm font-semibold text-white">새 기록</span> : null}
                </div>
                <p className="whitespace-pre-wrap text-xl font-semibold text-ink">{r.memo}</p>
                <p className="text-sm text-muted">
                  {r.reviewer} · <span className="num">{r.time}</span>
                </p>
              </li>
            );
          })}
        </ul>
      ) : items ? (
        <p className="text-muted">아직 확인 기록이 없습니다</p>
      ) : null}
    </div>
  );
}
