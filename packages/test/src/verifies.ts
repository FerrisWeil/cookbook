export type VerifiedTestFn = (...args: never[]) => unknown | Promise<unknown>;

/**
 * Compatibility pass-through for legacy requirement bindings.
 * New tests should pass their callback directly to `it(...)`.
 */
export function verifies(
  _id: string,
  _fingerprint: string,
  fn: VerifiedTestFn,
): VerifiedTestFn {
  return fn;
}
