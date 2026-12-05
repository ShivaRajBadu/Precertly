import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, codeAt, generateSecret, verifyTotp } from "./totp";

// RFC 6238 Appendix B test vector: ASCII secret "12345678901234567890", SHA-1.
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));

describe("totp", () => {
  it("round-trips base32", () => {
    const b = Buffer.from([0, 1, 2, 250, 255, 7, 9]);
    expect(base32Decode(base32Encode(b))).toEqual(b);
  });
  it("matches RFC 6238 vectors (last 6 digits)", () => {
    expect(codeAt(RFC_SECRET, Math.floor(59 / 30))).toBe("287082");
    expect(codeAt(RFC_SECRET, Math.floor(1111111109 / 30))).toBe("081804");
    expect(codeAt(RFC_SECRET, Math.floor(2000000000 / 30))).toBe("279037");
  });
  it("accepts one step of drift and rejects replays", () => {
    const s = generateSecret();
    const now = 1_800_000_000_000;
    const step = Math.floor(now / 30_000);
    expect(verifyTotp(s, codeAt(s, step - 1), null, now)).toBe(step - 1);
    expect(verifyTotp(s, codeAt(s, step), step, now)).toBeNull();
    expect(verifyTotp(s, codeAt(s, step - 3), null, now)).toBeNull();
    expect(verifyTotp(s, "12345", null, now)).toBeNull();
  });
});
