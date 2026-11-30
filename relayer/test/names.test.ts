import { describe, expect, it } from "vitest";
import { cleanName } from "../src/names.js";

describe("cleanName", () => {
  it("keeps an ordinary name", () => expect(cleanName("Nevin")).toBe("Nevin"));
  it("keeps accents and spaces", () => expect(cleanName("  Zoë   van der Merwe ")).toBe("Zoë van der Merwe"));
  it("drops markup and control characters", () => expect(cleanName("<b>Thabo</b>\u0007")).toBe("bThabo/b"));
  it("cuts at 20 characters", () => expect(cleanName("abcdefghijklmnopqrstuvwxyz")).toBe("abcdefghijklmnopqrst"));
  it("stays within the contract's 32 bytes", () => expect(new TextEncoder().encode(cleanName("😀".repeat(20))).length).toBeLessThanOrEqual(32));
  it("refuses a name with no letters or digits", () => expect(cleanName("  ...  ")).toBe(""));
});
