import Std

namespace LeanMath

/-- Euclid's algorithm on natural numbers. We take gcd(0, 0) to be 0. -/
def euclid (a b : Nat) : Nat :=
  if a = 0 then b
  else euclid (b % a) a
termination_by a
decreasing_by exact Nat.mod_lt b (by omega)

/-- The implementation agrees with Lean's greatest common divisor on every input. -/
theorem euclid_correct (a b : Nat) : euclid a b = Nat.gcd a b := by
  rw [euclid]
  split
  · rename_i h
    simp [h]
  · rw [euclid_correct (b % a) a, ← Nat.gcd_rec a b]
termination_by a
decreasing_by exact Nat.mod_lt b (by omega)

theorem euclid_divides (a b : Nat) : euclid a b ∣ a ∧ euclid a b ∣ b := by
  rw [euclid_correct]
  exact Nat.gcd_dvd a b

end LeanMath
