"use client";

import type { Alarm as AlarmT } from "@/lib/useStage";

const COPY: Record<AlarmT["kind"], { stamp: string; line: string }> = {
  ReservesShort: { stamp: "Frozen", line: "The bank holds less than the club is owed. No payout until it does." },
  AlreadyRecorded: { stamp: "Refused", line: "That Investec transaction was counted once. It will not be counted twice." },
  CountedTwice: { stamp: "Counted twice", line: "Version one recorded the same bank payment twice. The chain now says more came in than the bank received." },
  Refused: { stamp: "Refused", line: "The contract said no." },
};

/** The whole screen goes red and a stamp lands on it. Click or Esc to dismiss. */
export function Alarm({ alarm, onDismiss }: { alarm: AlarmT | null; onDismiss: () => void }) {
  if (!alarm) return null;
  const c = COPY[alarm.kind];
  // DEMO 5's V1: put the two numbers that disagree on the screen, big
  const m = alarm.kind === "CountedTwice" ? /seat (\d+): V1 says (R[\d,.]+).*received (R[\d,.]+)/.exec(alarm.detail) : null;
  const figures = m ? { seat: m[1], v1: m[2], bank: m[3] } : null;
  return (
    <div className={`${alarm.kind === "CountedTwice" ? "alarm-amber" : "alarm"} fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center p-16 text-paper`} onClick={onDismiss} role="alert">
      <div className={`stamp leading-none ${c.stamp.length > 8 ? "text-[10vw]" : "text-[14vw]"}`} style={{ borderWidth: "0.6vw" }}>
        {c.stamp}
      </div>
      <p className="font-display mt-[4vw] max-w-[70vw] text-center text-[2.8vw] leading-tight">{c.line}</p>
      {figures ? (
        <div className="mt-[3.5vw] flex items-end gap-[6vw]">
          <div className="text-center">
            <div className="font-display tnum text-[6vw] font-medium leading-none">{figures.v1}</div>
            <div className="mt-[1vw] text-[1.6vw] opacity-85">V1 says seat {figures.seat} paid</div>
          </div>
          <div className="text-center opacity-80">
            <div className="font-display tnum text-[6vw] font-medium leading-none">{figures.bank}</div>
            <div className="mt-[1vw] text-[1.6vw]">the bank received</div>
          </div>
        </div>
      ) : (
        <p className="font-mono mt-[3vw] text-[1.5vw] opacity-80">{alarm.detail}</p>
      )}
    </div>
  );
}
