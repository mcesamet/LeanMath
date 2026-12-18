import Std

namespace LeanMath

/-- Repeated squaring with reduction after each product.
The subtype prevents a zero modulus. Each call halves the exponent. -/
def modPower (base exponent : Nat) (m : {n : Nat // 0 < n}) : Nat :=
  if exponent = 0 then 1 % m.val
  else
    let half := modPower base (exponent / 2) m
    let square := half * half % m.val
    if exponent % 2 = 0 then square
    else square * (base % m.val) % m.val
termination_by exponent
decreasing_by omega

private theorem product_mod (x y n : Nat) : x % n * (y % n) % n = x * y % n :=
  (Nat.mul_mod x y n).symm

/-- The efficient algorithm gives the same remainder as direct exponentiation. -/
theorem modPower_correct (b e : Nat) (m : {n : Nat // 0 < n}) :
    modPower b e m = b ^ e % m.val := by
  rw [modPower]
  split
  · rename_i h
    simp [h]
  · rw [modPower_correct b (e / 2) m]
    simp only [product_mod, ← Nat.pow_add]
    split
    · have he : e / 2 + e / 2 = e := by omega
      rw [he]
    · have he : (e / 2 + e / 2).succ = e := by omega
      rw [← Nat.pow_succ, he]
termination_by e
decreasing_by omega

end LeanMath
