// Constant-time comparison for shared webhook secrets.
//
// Every webhook secret in this project is compared against a value supplied by
// the caller's HTTP header. A plain `!==` returns as soon as the first byte
// differs, which leaks, byte by byte and through response timing, how much of
// a guess was correct. This helper walks the whole expected string and
// accumulates the differences instead (`mismatch |= a ^ b`), so the work is
// independent of where the mismatch is.
//
// The length check is not secret-dependent in a meaningful way: the secret is
// compared against arbitrary caller input, so an attacker learns only that a
// wrong-length guess is wrong, not anything about its content.
//
// Fail-closed by construction: a missing or empty configured secret (an
// unconfigured deployment) matches nothing, so a misconfigured function
// rejects every caller instead of accepting them.

export function timingSafeEqualString(
  supplied: string | null | undefined,
  expected: string | null | undefined,
): boolean {
  if (typeof supplied !== 'string' || typeof expected !== 'string') {
    return false
  }
  if (expected.length === 0 || supplied.length !== expected.length) {
    return false
  }
  let mismatch = 0
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= expected.charCodeAt(index) ^ supplied.charCodeAt(index)
  }
  return mismatch === 0
}
