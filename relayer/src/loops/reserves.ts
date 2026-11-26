import type { PrivateKeyAccount, PublicClient, Address } from "viem";
import type { InvestecClient } from "../investec/client.js";
import { randsToCents } from "../investec/reference.js";
import type { StokvelContract } from "../chain.js";
import { eip712Domain, errorText, types } from "../chain.js";
import type { Logger } from "../log.js";
import type { Feed } from "../feed.js";

/**
 * Loop 2: proof of reserves. Read the account balance, sign it with the attestor key, post it.
 * The timestamp is the latest block's, not the laptop's, so Anvil time travel and Base Sepolia both
 * work. The contract refuses a timestamp that does not increase, so a quiet chain is not re-signed.
 */
export function createReservesLoop(o: {
  investec: InvestecClient;
  accountId: string;
  contract: StokvelContract;
  publicClient: PublicClient;
  attestor: PrivateKeyAccount;
  chainId: number;
  address: Address;
  log: Logger;
  feed: Feed;
}) {
  const { investec, contract, publicClient, attestor, log, feed } = o;
  const domain = eip712Domain(o.chainId, o.address);

  async function sign(cents: bigint, at: bigint) {
    return attestor.signTypedData({ domain, types, primaryType: "Reserves", message: { cents, at } });
  }

  const owedNow = async () => (await contract.read.pot()) + (await contract.read.unsettled());

  // What the club is owed, read on both sides of the balance. A contribution that the poll records
  // while we read the bank would otherwise land in "owed" but not in the balance, and the feed would
  // flash "Reserves short" for one tick in the middle of a demo. If the chain moved, read again.
  async function snapshot() {
    for (let i = 0; ; i++) {
      const before = await owedNow();
      const balance = await investec.balance(o.accountId);
      const after = await owedNow();
      if (before === after || i === 2) return { balance, owed: after };
    }
  }

  async function tick(): Promise<{ posted: boolean; cents: bigint; at: bigint; reason?: string }> {
    const [{ balance, owed }, block, last] = await Promise.all([
      snapshot(),
      publicClient.getBlock(),
      contract.read.reservesAt(),
    ]);
    // an overdrawn account holds nothing for the club: attest zero rather than a negative number,
    // which the contract's uint can't take (and which would stop every attestation after it)
    const raw = randsToCents(balance.currentBalance);
    const cents = raw < 0n ? 0n : raw;
    const at = block.timestamp;
    if (at <= BigInt(last)) return { posted: false, cents, at, reason: "no new block since last attestation" };
    const sig = await sign(cents, at);
    try {
      const hash = await contract.write.postReserves([cents, at, sig]);
      // wait until it's mined: the tick that follows tries to close the round against it, and an
      // attestation still in the mempool reads as ReservesStale instead of the real answer
      await publicClient.waitForTransactionReceipt({ hash, timeout: 30_000 });
      log.info({ cents: String(cents), owed: String(owed), at: String(at), hash }, "postReserves");
      feed.push({
        kind: "reserves",
        title: owed > cents ? "Reserves short" : "Reserves attested",
        detail: `bank holds ${String(cents)} cents, club is owed ${String(owed)}`,
        hash,
        ...(owed > cents ? { error: `ReservesShort(${cents}, ${owed})` } : {}),
      });
      return { posted: true, cents, at };
    } catch (err) {
      const text = errorText(err);
      log.warn({ err: text }, "postReserves refused");
      return { posted: false, cents, at, reason: text };
    }
  }

  return { tick, sign };
}
