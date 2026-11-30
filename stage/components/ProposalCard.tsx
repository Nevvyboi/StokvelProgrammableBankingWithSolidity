"use client";

import { useEffect, useRef, useState } from "react";
import type { ChainState, ProposalState, StokvelEvent } from "@/lib/chain";
import { MEMBERS, displayName, formatRandsShort, short } from "@/lib/members";
import { Patch } from "@/lib/quilt";

const APPLIED_MS = 15_000;
const QUORUM = 4;

/**
 * The proposal being voted on, the way the room should see it during DEMO 7 and 8: what is being
 * decided in plain words, each member's signature arriving in their colour, then the waiting period
 * and the moment it applies. Returns null when nothing is being voted on.
 */
export function useActiveProposal(state: ChainState | null): { proposal: ProposalState; applied: boolean } | null {
  const latest = state?.proposals.at(-1) ?? null;
  const seenOpen = useRef<Set<string>>(new Set());
  const [appliedUntil, setAppliedUntil] = useState<{ id: string; until: number } | null>(null);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!latest) return;
    const id = latest.id.toString();
    if (!latest.executed) seenOpen.current.add(id);
    // only a proposal this screen watched being voted on gets the APPLIED moment
    else if (seenOpen.current.has(id) && appliedUntil?.id !== id) setAppliedUntil({ id, until: Date.now() + APPLIED_MS });
  }, [latest, appliedUntil]);

  useEffect(() => {
    if (!appliedUntil) return;
    const t = setTimeout(() => tick((x) => x + 1), Math.max(0, appliedUntil.until - Date.now()) + 50);
    return () => clearTimeout(t);
  }, [appliedUntil]);

  if (!latest) return null;
  if (!latest.executed) return { proposal: latest, applied: false };
  if (appliedUntil?.id === latest.id.toString() && Date.now() < appliedUntil.until) return { proposal: latest, applied: true };
  return null;
}

function headline(p: ProposalState, state: ChainState): { title: string; detail: string } {
  if (p.kind === 0) {
    const verb = p.executed ? "The contribution is now" : p.value > state.contributionCents ? "Raise the contribution" : "Lower the contribution";
    return p.executed
      ? { title: `${verb} ${formatRandsShort(p.value)}`, detail: "a month, for every member, from the next payment" }
      : { title: verb, detail: `${formatRandsShort(state.contributionCents)} to ${formatRandsShort(p.value)} a month` };
  }
  if (p.kind === 1) {
    const who = displayName(p.memberId, state);
    return p.executed
      ? { title: `${who} has a new card`, detail: `seat ${MEMBERS[p.memberId]?.number ?? ""} moved to ${short(p.newAddr, 4)}; the old card is nobody` }
      : { title: `Move ${who}'s seat to a new card`, detail: `seat ${MEMBERS[p.memberId]?.number ?? ""} to the spare card ${short(p.newAddr, 4)}` };
  }
  return { title: p.kind === 2 ? "Replace the relayer" : "Replace the attestor", detail: short(p.newAddr, 6) };
}

export function ProposalCard({ state, events, proposal, applied }: { state: ChainState; events: StokvelEvent[]; proposal: ProposalState; applied: boolean }) {
  const voters = new Set(events.filter((e) => e.name === "Voted" && BigInt(e.args.id as bigint | string) === proposal.id).map((e) => Number(e.args.memberId)));
  const { title, detail } = headline(proposal, state);
  const left = proposal.eta ? Math.max(0, proposal.eta - state.blockTime) : 0;
  const status = applied
    ? "Applied by the contract."
    : proposal.eta
      ? `Majority reached. Waiting period: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left (48 hours in real life).`
      : `Collecting signatures on members' phones. ${Math.max(0, QUORUM - proposal.yes)} more to carry it.`;
  return (
    <section className="page flex h-full flex-col">
      <div className="running-head">
        <span>
          <b>The vote</b> · proposal #{proposal.id.toString()}
        </span>
        <span className="font-mono">
          {proposal.yes} of 6 signed · {QUORUM} carries it
        </span>
      </div>
      <div className="mt-8">
        <div className="font-display text-[3.1rem] font-medium leading-[1.05] tracking-tight">{title}</div>
        <div className="mt-3 text-[1.6rem] text-muted">{detail}</div>
      </div>
      <div className="mt-10 grid grid-cols-3 gap-x-6 gap-y-6">
        {MEMBERS.map((m) => {
          const yes = voters.has(m.memberId);
          return (
            <div key={m.number} className={`flex items-center gap-3 transition-opacity duration-500 ${yes ? "opacity-100" : "opacity-30"}`}>
              <Patch colour={m.colour} seed={`member:${m.number}`} size={44} />
              <div className="min-w-0">
                <div className="font-display truncate text-[1.35rem] font-medium" style={{ color: yes ? m.colour : undefined }}>
                  {displayName(m.memberId, state)}
                </div>
                <div className="text-sm text-muted">{yes ? "✓ signed" : "not yet"}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-8 flex gap-1.5" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`h-2.5 flex-1 rounded-full ${i < proposal.yes ? "bg-success" : "bg-line"} ${i === QUORUM - 1 ? "ring-2 ring-paper/60 ring-offset-2 ring-offset-bg" : ""}`} />
        ))}
      </div>
      <div className="mt-auto flex items-end justify-between gap-6 pt-6">
        <p className="text-[1.25rem] leading-snug text-muted">{status}</p>
        {applied && (
          <div className="stamp stamp-land shrink-0 text-[2.6rem] text-success" style={{ borderWidth: 4 }}>
            Applied
          </div>
        )}
      </div>
    </section>
  );
}
