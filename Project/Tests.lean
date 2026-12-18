import LeanMath
open LeanMath
open LeanMath.Probability

-- Slow reference model. Keep each individual trial sequence separate.
private def enumerate (yes no : Nat) : Nat → List (Nat × Nat)
  | 0 => [(0, 1)]
  | n + 1 => (enumerate yes no n).flatMap fun (k, w) =>
      [(k, w * no), (k + 1, w * yes)]

private def testProbability : IO Unit := do
  unless (weighted ([] : List (Nat × Nat))).isNone &&
      (weighted [(1, 0)]).isNone && (binomial 3 2 1).isNone &&
      (binomial 3 0 0).isNone do
    throw (IO.userError "Accepted invalid weights or probability")
  unless die.given (· == 1) (· == 7) == none &&
      die.given (· == 6) (fun x => x % 2 == 0) == some (1 / 3) &&
      die.mean (fun x => x) == 7 / 2 do
    throw (IO.userError "Conditioning or expectation failed")
  let some pair := die.independent die | throw (IO.userError "Invalid pair")
  unless pair.prob (fun (x, y) => x + y == 7) == 1 / 6 do
    throw (IO.userError "Joint probability failed")
  let mut count := 0
  for n in [:8] do
    for b in [1:7] do
      for a in [:b+1] do
        let some d := binomial n a b | throw (IO.userError "No distribution")
        let some ref := weighted (enumerate a (b-a) n) | throw (IO.userError "No reference")
        unless total d.rows == b ^ n && d.mean (fun x => x) == (n : Rat) * a / b do
          throw (IO.userError s!"Total or expectation failed for {n} trials at {a}/{b}")
        for k in [:n+2] do
          unless exactly n k a b == some (ref.prob (· == k)) &&
              atLeast n k a b == some (ref.prob (fun x => decide (k ≤ x))) do
            throw (IO.userError s!"Binomial mismatch at n={n}, k={k}, p={a}/{b}")
          count := count + 1
  IO.println s!"Passed {count} binomial cases (point and tail probabilities) and distribution checks."

private def check (actual expected : Nat) (label : String) : IO Unit := do
  unless actual == expected do
    throw (IO.userError s!"{label} returned {actual}, expected {expected}")

def main : IO Unit := do
  testProbability
  for a in [:51] do
    for b in [:51] do
      check (euclid a b) (Nat.gcd a b) s!"gcd {a} {b}"
  for b in [:16] do
    for e in [:21] do
      for k in [:17] do
        let m := k + 1
        check (modPower b e ⟨m, Nat.succ_pos k⟩) (b ^ e % m) s!"powmod {b} {e} {m}"
  for n in [:201] do
    check (triangleFast n) (triangle n) s!"sum {n}"
  IO.println "Passed 8,514 checks across gcd, powmod and sum."
