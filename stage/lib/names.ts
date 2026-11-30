/**
 * The name a volunteer types on their phone in DEMO 1. It ends up on the projector and on chain,
 * so it is tidied the same way here, on the signing page and in the stage: no control characters,
 * no angle brackets, single spaces, at most 20 characters and 32 bytes (the contract's limit).
 * Returns "" when nothing usable is left. relayer/src/names.ts is the same function.
 */
export function cleanName(raw: string): string {
  let s = raw
    .normalize("NFC")
    .replace(/[\p{C}<>]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  s = Array.from(s).slice(0, 20).join("").trim();
  while (new TextEncoder().encode(s).length > 32) s = Array.from(s).slice(0, -1).join("").trim();
  return /[\p{L}\p{N}]/u.test(s) ? s : "";
}
