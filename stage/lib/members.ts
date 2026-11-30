export type MemberInfo = { memberId: number; number: string; name: string; colour: string };

export const MEMBERS: MemberInfo[] = [
  { memberId: 0, number: "01", name: "Lerato", colour: "#F4A261" },
  { memberId: 1, number: "02", name: "Thabo", colour: "#2A9D8F" },
  { memberId: 2, number: "03", name: "Aisha", colour: "#E76F51" },
  { memberId: 3, number: "04", name: "Johan", colour: "#8AB17D" },
  { memberId: 4, number: "05", name: "Priya", colour: "#B388EB" },
  { memberId: 5, number: "06", name: "Sipho", colour: "#E9C46A" },
];

export function member(memberId: number | bigint): MemberInfo {
  const id = Number(memberId);
  return MEMBERS[id] ?? { memberId: id, number: String(id + 1).padStart(2, "0"), name: `Member ${id + 1}`, colour: "#8A96AD" };
}

const HIDDEN_KEY = "stokvel:hidden-names";

/** Members whose typed name the presenter has taken off this screen (run sheet: hide 03). */
export function hiddenNames(): Set<number> {
  try {
    return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]") as number[]);
  } catch {
    return new Set();
  }
}

export function setHiddenName(memberId: number, hidden: boolean) {
  const set = hiddenNames();
  if (hidden) set.add(memberId);
  else set.delete(memberId);
  try {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...set]));
  } catch {
    // private window: the hide just doesn't survive a reload
  }
}

/** A seat before anyone has named it. The printed cards say the same: "Seat 03". */
export function seatLabel(memberId: number | bigint): string {
  return `Seat ${member(memberId).number}`;
}

/**
 * The name to show for a member: what they typed on their phone when they signed the constitution
 * (stored on chain, signed by their card), or the card's printed name until they have. The
 * presenter can hide a typed name from this screen, and the card's name comes back.
 */
export function displayName(memberId: number | bigint, state?: { members?: { name?: string }[] } | null): string {
  const id = Number(memberId);
  const typed = state?.members?.[id]?.name;
  if (typed && !(typeof window !== "undefined" && hiddenNames().has(id))) return typed;
  return seatLabel(id);
}

export function formatRands(cents: bigint | number | string): string {
  const c = BigInt(cents);
  const neg = c < 0n;
  const abs = neg ? -c : c;
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}R${whole}.${frac}`;
}

export function formatRandsShort(cents: bigint | number | string): string {
  const c = BigInt(cents);
  if (c % 100n === 0n) return `R${(c / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
  return formatRands(c);
}

export function short(hex: string, n = 6): string {
  return hex.length > 2 * n + 2 ? `${hex.slice(0, n + 2)}…${hex.slice(-n)}` : hex;
}
