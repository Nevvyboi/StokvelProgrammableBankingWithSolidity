"use client";

import { reconcile, type BlockInfo, type ChainState, type StokvelEvent } from "@/lib/chain";
import { MEMBERS, displayName, formatRands } from "@/lib/members";
import { Patch } from "@/lib/quilt";

/** A short chain of blocks, drawn as linked boxes. The newest slides in on the left. */
export function Blocks({ blocks }: { blocks: BlockInfo[] }) {
  return (
    <div className="flex items-center overflow-hidden">
      {blocks.slice(0, 7).map((b, i) => (
        <div key={b.hash} className="slide-in flex items-center">
          <div className={`font-mono border px-2.5 py-1 text-sm leading-tight ${i === 0 ? "border-text text-text" : "border-rule text-muted"}`}>
            <div>#{b.number.toString()}</div>
            <div className="text-[10px] opacity-70">{b.hash.slice(2, 8)}</div>
          </div>
          {i < Math.min(blocks.length, 7) - 1 && <div className="h-px w-3 bg-rule" />}
        </div>
      ))}
    </div>
  );
}

/** Reserves as an auditor's reconciliation: two figures and a verdict, not a progress bar. */
export function Reconciliation({ state, events }: { state: ChainState; events: StokvelEvent[] }) {
  const owed = state.pot + state.unsettled;
  const held = state.reservesCents;
  const verdict = reconcile(state, events);
  const age = Math.max(0, state.blockTime - state.reservesAt);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-6">
      <table className="ledger text-[1.15rem]">
        <tbody>
          <tr>
            <td>Bank holds, signed by the attestor</td>
            <td className="num">{formatRands(held)}</td>
          </tr>
          <tr>
            <td>Club is owed, pot plus payouts in flight</td>
            <td className="num">{formatRands(owed)}</td>
          </tr>
          <tr>
            <td className="text-muted">Attested</td>
            <td className="num text-muted">{state.reservesAt ? `${age}s ago` : "never"}</td>
          </tr>
        </tbody>
      </table>
      <div className={`stamp text-2xl ${verdict === "stale" || verdict === "checking" ? "soft text-muted" : verdict === "short" ? "text-danger" : "text-success"}`}>
        {verdict === "stale" ? "Stale" : verdict === "checking" ? "Checking" : verdict === "short" ? `Short ${formatRands(owed - held)}` : "Covered"}
      </div>
    </div>
  );
}

/** The roster: six numbered rows in rotation order, with the month's stamp on each. */
export function Roster({ state, events = [], compact = false }: { state: ChainState; events?: StokvelEvent[]; compact?: boolean }) {
  // seats whose card the committee replaced (DEMO 8): the member and the name stay, the card changed
  const rotated = new Set(events.filter((e) => e.name === "KeyRotated").map((e) => Number(e.args.memberId)));
  return (
    <table className={`ledger roster ${compact ? "text-base" : "text-[1.25rem]"}`}>
      <tbody>
        {state.members.map((m) => {
          const info = MEMBERS[m.memberId]!;
          const paid = m.paidThisRound >= state.contributionCents;
          const partial = !paid && m.paidThisRound > 0n;
          const next = m.memberId === state.recipient;
          return (
            <tr key={m.memberId}>
              <td className={`font-display w-12 ${compact ? "text-xl" : "text-2xl"} font-medium text-muted`}>{info.number}</td>
              <td className="w-14">
                <Patch colour={info.colour} seed={`member:${info.number}`} size={compact ? 30 : 34} />
              </td>
              <td className="font-display font-medium">
                {displayName(m.memberId, state)}
                {m.joined ? <span className="ml-2 text-sm font-normal text-success">✓ signed in</span> : <span className="ml-2 text-sm font-normal text-muted">not signed</span>}
                {rotated.has(m.memberId) && <span className="stamp soft ml-2 align-middle text-xs text-paper">new card</span>}
              </td>
              <td className="margin-note" style={{ color: info.colour }}>
                {next ? "← this month's payout" : ""}
              </td>
              <td className="num text-muted">{partial ? formatRands(m.paidThisRound) : ""}</td>
              <td className="w-24 text-right">
                {paid ? <span className="stamp soft text-base text-success">Paid</span> : <span className="text-base text-muted">due</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function PotLine({ state }: { state: ChainState }) {
  const ends = new Date(state.roundEndsAt * 1000);
  const over = state.blockTime >= state.roundEndsAt;
  const who = MEMBERS[state.recipient]!;
  return (
    <div className="flex items-end justify-between gap-8">
      <div>
        <div className="text-lg text-muted">Pot, round {(state.round + 1n).toString()}</div>
        <div className="font-display tnum text-[5.2rem] font-medium leading-none tracking-tight">{formatRands(state.pot)}</div>
      </div>
      <div className="mb-2 text-right text-[1.2rem] leading-snug">
        <div className="text-muted">{over ? "Round over. Waiting for reserves and a close." : "Pays out to"}</div>
        {!over && (
          <div className="font-display text-2xl font-medium">
            {who.number} {displayName(state.recipient, state)} on {ends.toLocaleDateString("en-ZA", { day: "numeric", month: "long" })}
          </div>
        )}
        {state.unsettled > 0n && <div className="font-mono text-base text-lerato">{formatRands(state.unsettled)} on its way through the bank</div>}
      </div>
    </div>
  );
}
