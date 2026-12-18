import LeanMath
open LeanMath
open LeanMath.Probability

private def usage : IO UInt32 := do
  IO.eprintln "Usage: algorithms exact N K A B | tail N K A B"
  IO.eprintln "For N trials with success chance A/B, ask for exactly or at least K successes."
  IO.eprintln "Also supports gcd A B | powmod BASE EXP MOD | sum N"
  IO.eprintln "Use natural numbers and a positive modulus."
  return 1

def main (args : List String) : IO UInt32 := do
  match args with
  | [] =>
    IO.println s!"Fair die, P(even) = {die.prob (fun x => x % 2 == 0)}"
    IO.println s!"Fair die, expected value = {die.mean (fun x => x)}"
    let some p := exactly 10 5 1 2 | return 1
    let some q := atLeast 3 1 1 6 | return 1
    IO.println s!"Exactly 5 heads in 10 fair flips = {p}"
    IO.println s!"At least one six in 3 independent rolls = {q}"
  | [op, n, k, a, b] =>
    unless op == "exact" || op == "tail" do return ← usage
    let some trials := n.toNat? | return ← usage
    let some hits := k.toNat? | return ← usage
    let some num := a.toNat? | return ← usage
    let some den := b.toNat? | return ← usage
    let f := if op == "exact" then exactly else atLeast
    let some p := f trials hits num den | return ← usage
    IO.println p
  | ["gcd", a, b] =>
    let some x := a.toNat? | return ← usage
    let some y := b.toNat? | return ← usage
    IO.println (euclid x y)
  | ["powmod", a, b, m] =>
    let some x := a.toNat? | return ← usage
    let some y := b.toNat? | return ← usage
    let some n := m.toNat? | return ← usage
    if h : 0 < n then IO.println (modPower x y ⟨n, h⟩) else return ← usage
  | ["sum", n] =>
    let some x := n.toNat? | return ← usage
    IO.println (triangleFast x)
  | _ => return ← usage
  return 0
