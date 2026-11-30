"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Patch } from "@/lib/quilt";
import type { MemberInfo } from "@/lib/members";

/** A light buzz on phones that have one; nothing anywhere else. */
export function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // no vibration on this device
  }
}

type CardMark = { text: string; tone: "seat" | "danger" } | null;

/**
 * The member card as it is printed, drawn on the phone: the quilt strip down the left, the patch,
 * the seat number in the seat's colour, and the name. While the volunteer types, their name is
 * printed onto the card in place of the card's own; after signing, the card gets a stamp.
 */
export function SeatCard({ info, name, printed, mark, line }: { info: MemberInfo | null; name: string; printed: boolean; mark: CardMark; line: string }) {
  const colour = info?.colour ?? "#8a96ad";
  const number = info?.number ?? "??";
  const seed = info ? `member:${info.number}` : "stranger";
  const size = name.length <= 8 ? "text-[2.35rem]" : name.length <= 13 ? "text-[1.85rem]" : "text-[1.4rem]";
  return (
    <div className="relative w-full" style={{ aspectRatio: "85.6 / 54" }}>
      <div className={`seat-card absolute inset-0 flex overflow-hidden rounded-[14px] bg-bg ${info ? "" : "grayscale"}`} style={{ "--seat": colour } as CSSProperties}>
        <div className="flex w-[17%] shrink-0 flex-col">
          {[0, 1, 2].map((i) => (
            <Patch key={i} colour={colour} seed={`${seed}:${i}`} size={200} n={4} className="h-1/3 w-full" style={{ height: "33.34%", width: "100%" }} base="#13203a" />
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col px-[5%] pb-[4%] pt-[6%]">
          <div className="flex items-start gap-3">
            <Patch colour={colour} seed={seed} size={52} base="#13203a" className="shrink-0" />
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="font-display text-[0.7rem] font-medium tracking-[0.14em] text-paper">THE Q4 STOKVEL</div>
              <div className="font-mono mt-0.5 truncate text-[0.62rem] text-muted">q4 2026</div>
            </div>
            <div className="font-display text-[1.35rem] leading-none" style={{ color: colour }}>
              {number}
            </div>
          </div>
          <div className="mt-auto">
            <div key={printed ? name : "printed"} className={`font-display ${size} truncate font-bold leading-[1.05] tracking-[-0.01em] ${printed ? "card-ink text-paper" : "text-paper/30"}`}>
              {name}
            </div>
            <div className="mt-2 border-t border-muted/50 pt-1.5 text-[0.7rem] text-muted">{line}</div>
          </div>
        </div>
      </div>
      {mark && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className={`stamp stamp-land bg-bg/70 backdrop-blur-[1px] ${mark.text.length > 8 ? "text-[1.5rem]" : "text-[2.1rem]"}`} style={{ color: mark.tone === "seat" ? colour : "var(--color-danger)" }}>
            {mark.text}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Press and hold to sign. A signature should be a decision, not a stray tap on a crowded stage:
 * the button fills in the seat's colour over about a second, and letting go early cancels it.
 * Keyboard users (and the station's operator) press Enter or Space and it signs at once.
 */
export function HoldToSign({ label, busyLabel, colour, busy, disabled, onSign }: { label: string; busyLabel: string; colour: string; busy: boolean; disabled: boolean; onSign: () => void }) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const done = useRef(false);
  const HOLD_MS = 900;

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (!done.current) setP(0);
  }, []);

  const begin = () => {
    if (disabled || busy) return;
    done.current = false;
    start.current = performance.now();
    buzz(8);
    const tick = (t: number) => {
      const next = Math.min(1, (t - start.current) / HOLD_MS);
      setP(next);
      if (next >= 1) {
        done.current = true;
        buzz(30);
        onSign();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    if (!busy) {
      done.current = false;
      setP(0);
    }
  }, [busy]);

  const text = busy ? busyLabel : p > 0 ? "Keep holding" : label;
  const fill = busy ? 1 : p;
  return (
    <button
      type="button"
      disabled={disabled && !busy}
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        begin();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled && !busy) {
          e.preventDefault();
          onSign();
        }
      }}
      className="hold relative h-16 w-full touch-none select-none overflow-hidden rounded-full border border-line bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-paper disabled:opacity-35"
      style={{ "--fill": `${fill * 100}%`, "--seat": colour } as CSSProperties}
    >
      <span className="font-display relative text-[1.35rem] font-medium text-paper">{text}</span>
      <span aria-hidden className="hold-fill font-display absolute inset-0 flex items-center justify-center text-[1.35rem] font-medium text-ink">
        {text}
      </span>
    </button>
  );
}

/** The contract's refusals, said the way a volunteer can act on them. */
export function plainError(error: string | undefined): string {
  const e = error ?? "";
  if (e.startsWith("AlreadyJoined")) return "This card has already signed the constitution.";
  if (e.startsWith("AlreadyVoted") || e.startsWith("BadNonce")) return "This card has already signed this vote.";
  if (e.startsWith("NotMember")) return "This card isn't in the club.";
  if (e.startsWith("BadName")) return "The club can't use that name. Use letters, numbers and spaces.";
  if (e.startsWith("ProposalExpired") || e.startsWith("AlreadyExecuted")) return "That vote has already closed.";
  return e || "Something went wrong between this phone and the chain. Scan the card again.";
}
