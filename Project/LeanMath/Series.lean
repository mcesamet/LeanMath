import Std

namespace LeanMath

/-- The sum 1 + 2 + ... + n. The empty sum is zero. -/
def triangle : Nat → Nat
  | 0 => 0
  | n + 1 => triangle n + (n + 1)

/-- A closed form for the sum, proved by induction without division. -/
theorem twice_triangle (n : Nat) : 2 * triangle n = n * (n + 1) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [triangle, Nat.mul_add, ih, Nat.mul_add (n + 1) (n + 1) 1,
        Nat.add_mul n 1, Nat.one_mul, Nat.mul_one]
    omega

/-- Compute the same sum without recursion. -/
def triangleFast (n : Nat) : Nat := n * (n + 1) / 2

theorem triangleFast_correct (n : Nat) : triangleFast n = triangle n := by
  unfold triangleFast
  rw [← twice_triangle]
  omega

end LeanMath
