"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { useStage } from "@/lib/useStage";
import { MEMBERS, displayName, seatLabel } from "@/lib/members";
import { cleanName } from "@/lib/names";
import { HoldToSign, SeatCard, buzz, plainError } from "@/components/SignParts";
import { accountFromKey, describeProposal, nonceOf, parseCardQr, relayerPost, signJoin, signVote } from "@/lib/signing";
import type { ProposalState } from "@/lib/chain";
import { stokvelAbi } from "@/lib/abi";

type Done = { step: "done"; ok: boolean; kind: "join" | "vote"; memberId: number | null; name: string; text: string; hash?: string };
type Phase = { step: "scan" } | { step: "holding"; address: string; memberId: number | null } | Done;

/**
 * The signing slip. A volunteer's phone camera opens it straight from the card's QR (the key rides
 * after the #, which browsers never send to the server); or the station at the side of the stage
 * scans the card (webcam, or a USB scanner that types). Read the sentence, press Sign, and the key
 * is dropped from memory. It never leaves this page.
 */
export default function Sign() {
  const s = useStage({ poll: 2500 });
  const [phase, setPhase] = useState<Phase>({ step: "scan" });
  const [chosen, setChosen] = useState<bigint | null>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [constitution, setConstitution] = useState("");
  // DEMO 1: the name the volunteer types. It is signed together with the constitution and stored
  // on chain, so the projector shows it instead of the card's printed name.
  const [typed, setTyped] = useState("");
  const keyRef = useRef<`0x${string}` | null>(null);
  const wedge = useRef("");
  const videoRef = useRef<HTMLVideoElement>(null);
  // a card opened from the phone camera: take the key out of the address bar at once, so it isn't
  // left in the tab or the history, and hold it until the chain client is ready
  const fromLink = useRef<`0x${string}` | null | undefined>(undefined);
  if (fromLink.current === undefined && typeof window !== "undefined") {
    fromLink.current = window.location.hash ? parseCardQr(window.location.href) : null;
  }
  // after hydration, or the router puts the URL it started with (key and all) back
  useEffect(() => {
    if (!window.location.hash) return;
    const clean = window.location.pathname + window.location.search;
    window.history.replaceState(window.history.state, "", clean);
    const t = setTimeout(() => window.location.hash && window.history.replaceState(window.history.state, "", clean), 500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    fetch("/api/constitution").then((r) => r.json()).then((d) => setConstitution(d.text));
  }, []);

  const acceptKey = useCallback(
    async (key: `0x${string}`) => {
      if (!s.client || !s.cfg) return;
      keyRef.current = key;
      const address = accountFromKey(key).address;
      const idPlusOne = await s.client.readContract({ address: s.cfg.stokvel, abi: stokvelAbi, functionName: "idOf", args: [address] });
      setPhase({ step: "holding", address, memberId: idPlusOne === 0n ? null : Number(idPlusOne) - 1 });
      setChosen(null);
      setTyped("");
    },
    [s.client, s.cfg],
  );

  useEffect(() => {
    if (fromLink.current && s.client && s.cfg) {
      const key = fromLink.current;
      fromLink.current = null;
      acceptKey(key);
    }
  }, [s.client, s.cfg, acceptKey]);

  // a USB scanner acts as a keyboard: it types the QR text fast and presses Enter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase.step !== "scan" || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Enter") {
        const key = parseCardQr(wedge.current);
        wedge.current = "";
        if (key) acceptKey(key);
        return;
      }
      if (e.key.length === 1) wedge.current += e.key;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase.step, acceptKey]);

  // webcam path: jsQR on video frames
  useEffect(() => {
    if (!camera || phase.step !== "scan") return;
    let stream: MediaStream | null = null;
    let raf = 0;
    const canvas = document.createElement("canvas");
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        const loop = () => {
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext("2d")!;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height);
            const key = code ? parseCardQr(code.data) : null;
            if (key) {
              acceptKey(key);
              return;
            }
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch {
        setCamera(false);
      }
    };
    start();
    return () => {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera, phase.step, acceptKey]);

  const wipe = () => {
    keyRef.current = null;
    wedge.current = "";
  };

  const openProposals: ProposalState[] = (s.state?.proposals ?? []).filter((p) => !p.executed);
  const holding = phase.step === "holding" ? phase : null;
  const memberInfo = holding && holding.memberId !== null ? MEMBERS[holding.memberId] : null;
  const memberState = holding && holding.memberId !== null ? s.state?.members[holding.memberId] : null;
  const needsJoin = !!memberState && !memberState.joined;
  const name = cleanName(typed);
  const shownName = holding && holding.memberId !== null ? (needsJoin ? name || seatLabel(holding.memberId) : displayName(holding.memberId, s.state)) : "";
  const nameOf = (id: number) => displayName(id, s.state);
  const proposal = chosen !== null ? openProposals.find((p) => p.id === chosen) : needsJoin ? null : openProposals[openProposals.length - 1];
  const message = !holding || !s.state ? "" : holding.memberId === null ? "This card is not a member of the stokvel." : needsJoin ? (name ? `${name} signs the constitution of The Q4 Stokvel.` : "Type your name first.") : proposal ? describeProposal(proposal, s.state.contributionCents, shownName, nameOf) : "Nothing to sign right now.";
  const canSign = !!holding && holding.memberId !== null && (needsJoin ? !!name : !!proposal) && !busy;

  const sign = async () => {
    if (!s.cfg || !holding || !keyRef.current) return;
    setBusy(true);
    try {
      const account = accountFromKey(keyRef.current);
      let r: { ok: boolean; error?: string; hash?: string };
      if (needsJoin) {
        r = await relayerPost(s.cfg, "/join", { name, signature: await signJoin(account, s.cfg, constitution, name) });
      } else {
        const nonce = await nonceOf(s.cfg, account.address);
        r = await relayerPost(s.cfg, "/votes", { proposalId: proposal!.id.toString(), nonce: nonce.toString(), signature: await signVote(account, s.cfg, proposal!.id, nonce) });
      }
      wipe();
      const kind = needsJoin ? "join" : "vote";
      const seat = memberInfo?.number ?? "";
      const okText = kind === "join" ? `Look up at the big screen: line ${seat} is yours now, in your colour. Your card wrote it there.` : "Your vote is in. Watch the count on the big screen.";
      if (r.ok) buzz(60);
      setPhase({ step: "done", ok: r.ok, kind, memberId: holding.memberId, name: shownName, text: r.ok ? okText : plainError(r.error), hash: r.hash });
    } catch (err) {
      wipe();
      setPhase({ step: "done", ok: false, kind: needsJoin ? "join" : "vote", memberId: holding.memberId, name: shownName, text: plainError(String(err).split("\n")[0]) });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    wipe();
    setPhase({ step: "scan" });
    setChosen(null);
  };

  const rules = constitution
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s/.test(l))
    .map((l) => l.replace(/^\d+\.\s*/, ""));
  const done = phase.step === "done" ? phase : null;
  const doneInfo = done && done.memberId !== null ? MEMBERS[done.memberId]! : null;
  const seatColour = (memberInfo ?? doneInfo)?.colour ?? "#8a96ad";
  const rotation = (info: { memberId: number } | null) => (info ? `Turn in rotation: ${info.memberId + 1} of 6` : "Not a seat in this club");

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-5 sm:max-w-lg" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
      <header className="flex items-baseline justify-between border-t border-paper/80 pt-2 text-[0.8rem]">
        <span className="font-display font-medium text-paper">The Q4 Stokvel</span>
        <span className="font-mono text-muted">the key stays on this phone</span>
      </header>

      {phase.step === "scan" && (
        <section className="rise-in flex flex-1 flex-col pt-12">
          <h1 className="font-display text-[2.4rem] font-medium leading-[1.05] tracking-[-0.01em]">Scan the back of your card.</h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-muted">Point your phone camera at the QR code and tap the link it shows. At the signing station, hold the card to the scanner.</p>
          <div className="mt-10 flex flex-col gap-5">
            {camera ? (
              <video ref={videoRef} className="aspect-square w-full rounded-2xl border border-line object-cover" muted playsInline />
            ) : (
              <button className="font-display h-14 w-full rounded-full border border-paper text-lg font-medium text-paper outline-none focus-visible:ring-2 focus-visible:ring-paper" onClick={() => setCamera(true)}>
                Scan with this screen&apos;s camera
              </button>
            )}
            <input
              className="w-full border-b border-line bg-transparent py-2 font-mono text-[0.8rem] text-muted outline-none placeholder:text-muted/60 focus:border-muted"
              placeholder="or paste stokvel:v1:0x… and press Enter"
              aria-label="Card code"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const key = parseCardQr((e.target as HTMLInputElement).value);
                  (e.target as HTMLInputElement).value = "";
                  if (key) acceptKey(key);
                }
              }}
            />
          </div>
        </section>
      )}

      {holding && (
        <section className="rise-in flex flex-1 flex-col pt-6">
          <SeatCard
            info={memberInfo}
            name={memberInfo ? shownName : "Unknown card"}
            printed={!!memberInfo && (!needsJoin || !!name)}
            line={rotation(memberInfo)}
            mark={memberInfo ? null : { text: "Not a member", tone: "danger" }}
          />

          {!memberInfo && (
            <div className="mt-8">
              <h2 className="font-display text-[1.9rem] font-medium leading-tight">This card isn&apos;t in the club.</h2>
              <p className="mt-3 text-[1.05rem] leading-relaxed text-muted">If it was stolen, the members have already moved its seat to a new card. It can&apos;t sign anything.</p>
            </div>
          )}

          {memberInfo && needsJoin && (
            <label className="mt-8 block">
              <span className="font-display text-[1.35rem] font-medium leading-snug">What should the club call you?</span>
              <input
                autoFocus
                value={typed}
                maxLength={20}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                placeholder="Your first name"
                autoComplete="given-name"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint="done"
                className="name-field font-display mt-3 w-full border-b-2 border-line bg-transparent pb-2 text-[2rem] font-medium text-paper outline-none placeholder:text-muted/50"
                style={{ "--seat": memberInfo.colour } as React.CSSProperties}
              />
              <span className="mt-2 block text-[0.9rem] text-muted">A first name or a nickname. It goes up on the big screen, in your colour.</span>
            </label>
          )}

          {memberInfo && (
            <div className="mt-8 border-l-2 pl-4" style={{ borderColor: memberInfo.colour }}>
              <div className="text-[0.8rem] uppercase tracking-[0.14em] text-muted">{needsJoin ? "You are signing" : proposal ? "The club is voting" : "Nothing to sign"}</div>
              <p className={`font-display mt-2 text-[1.45rem] font-medium leading-snug ${needsJoin && !name ? "text-muted" : "text-paper"}`}>
                {needsJoin ? (name ? `${name} agrees to the seven rules of The Q4 Stokvel.` : "Type your name, then sign.") : message || "Reading the contract…"}
              </p>
              {needsJoin && rules.length > 0 && (
                <details className="group mt-3">
                  <summary className="cursor-pointer list-none text-[0.95rem] text-paper/80 underline decoration-line underline-offset-4">Read the seven rules</summary>
                  <ol className="mt-3 space-y-2 text-[0.92rem] leading-relaxed text-muted">
                    {rules.map((r, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-display w-4 shrink-0 text-paper/60">{i + 1}</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
              {!needsJoin && proposal && <div className="font-mono mt-3 text-[0.75rem] text-muted">{proposal.yes} of 6 have signed · 4 carries it</div>}
              {!needsJoin && !proposal && <p className="mt-2 text-[1rem] text-muted">Keep your card. You&apos;ll scan it again when the club votes.</p>}
              {!needsJoin && memberInfo && openProposals.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {openProposals.map((p) => (
                    <button key={p.id.toString()} onClick={() => setChosen(p.id)} className={`rounded-full border px-3 py-1 font-mono text-[0.8rem] ${proposal?.id === p.id ? "border-paper bg-paper text-ink" : "border-line text-muted"}`}>
                      vote #{p.id.toString()}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-auto flex flex-col gap-3 pt-10">
            {memberInfo && (needsJoin || proposal) && (
              <>
                <HoldToSign label={needsJoin ? "Hold to sign" : "Hold to approve"} busyLabel="Signing…" colour={memberInfo.colour} busy={busy} disabled={!canSign} onSign={sign} />
                <div className="font-mono text-center text-[0.68rem] text-muted/80">{needsJoin ? "signs Join(constitution, name) with your card's key" : "signs Vote(proposal, nonce) with your card's key"}</div>
              </>
            )}
            <button onClick={reset} className="h-12 text-[1rem] text-muted outline-none focus-visible:text-paper">
              {memberInfo && (needsJoin || proposal) ? "Cancel" : "Done"}
            </button>
          </div>
        </section>
      )}

      {done && (
        <section className="rise-in flex flex-1 flex-col pt-6">
          <SeatCard
            info={doneInfo}
            name={done.name || "Unknown card"}
            printed
            line={done.ok ? (done.kind === "join" ? "Signed the constitution" : "Voted") : rotation(doneInfo)}
            mark={{ text: done.ok ? (done.kind === "join" ? "Signed" : "Voted") : "Refused", tone: done.ok ? "seat" : "danger" }}
          />
          <h2 className="font-display mt-8 text-[2.1rem] font-medium leading-tight">
            {done.ok ? (done.kind === "join" ? `You're in, ${done.name}.` : `Counted, ${done.name}.`) : "Not signed."}
          </h2>
          <p className="mt-3 text-[1.1rem] leading-relaxed text-muted">{done.text}</p>
          {done.hash && (
            <div className="mt-6">
              <div className="text-[0.75rem] uppercase tracking-[0.14em] text-muted">Receipt on the chain</div>
              <div className="font-mono mt-1 break-all text-[0.78rem] leading-relaxed" style={{ color: seatColour }}>
                {done.hash}
              </div>
            </div>
          )}
          <div className="mt-auto pt-10">
            <p className="mb-4 text-center text-[0.9rem] text-muted">The key is gone from this page.</p>
            <button onClick={reset} className="font-display h-14 w-full rounded-full border border-paper text-lg font-medium text-paper outline-none focus-visible:ring-2 focus-visible:ring-paper">
              Done
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
