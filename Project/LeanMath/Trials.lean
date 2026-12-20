import LeanMath.Bell

/-! Finite Bell-game test. With fresh uniform settings each setting string
has weight 4^(-n). Devices can use the entire joint history between trials.
Hensen et al., Nature 526 (2015), Fig. 4 reports 196 wins in 245 trials.
This ideal-setting calculation does not model generator imperfections. -/
namespace LeanMath.Trials

abbrev History := List (Bool × Bool)
abbrev Plan := History → (Bool → Bool) × (Bool → Bool)

def wins (A B : Bool → Bool) (i j : Bool) := xor (A i) (B j) == (i && j)

def four (g : Bool → Bool → ℕ) := g false false + g false true + g true false + g true true

theorem three (A B : Bool → Bool) (u v : ℕ) (h : v ≤ u) :
    four (fun i j => if wins A B i j then u else v) ≤ 3*u + v := by
  rcases Bool.eq_false_or_eq_true (A false) with a|a <;>
    rcases Bool.eq_false_or_eq_true (A true) with b|b <;>
    rcases Bool.eq_false_or_eq_true (B false) with c|c <;>
    rcases Bool.eq_false_or_eq_true (B true) with d|d <;>
    simp [four, wins, a, b, c, d] <;> omega

/-- Number of strings with at most k losses, including strategies with memory.
The most recent setting pair is stored first. -/
def count (plan : Plan) : ℕ → History → ℕ → ℕ
  | 0, _, _ => 1
  | n+1, past, k => four fun i j =>
      if wins (plan past).1 (plan past).2 i j then count plan n ((i,j)::past) k
      else if k = 0 then 0 else count plan n ((i,j)::past) (k-1)

def term (n k : ℕ) := n.choose k * 3^(n-k)

def bound (n : ℕ) : ℕ → ℕ
  | 0 => 3^n
  | k+1 => bound n k + term n (k+1)

theorem pascal (n k : ℕ) : term (n+1) (k+1) = term n k + 3*term n (k+1) := by
  unfold term
  rw [Nat.choose_succ_succ, Nat.add_sub_add_right]
  by_cases h : k < n
  · rw [show n-k = n-(k+1)+1 by omega, pow_succ]
    ring
  · rw [Nat.choose_eq_zero_of_lt (by omega : n < k+1)]
    simp

theorem recurrence (n k : ℕ) :
    bound (n+1) (k+1) = 3*bound n (k+1) + bound n k := by
  induction k with
  | zero =>
    change 3^(n+1) + term (n+1) (0+1) = 3*(3^n + term n 1) + 3^n
    rw [pascal n 0]
    simp only [term, Nat.choose_zero_right, Nat.sub_zero, pow_succ]
    ring
  | succ k ih =>
    rw [bound, ih, pascal]
    simp only [bound]
    ring

theorem adaptive (plan : Plan) (n : ℕ) (past : History) (k : ℕ) :
    count plan n past k ≤ bound n k := by
  induction n generalizing past k with
  | zero =>
    rw [count]
    induction k with
    | zero => simp [bound]
    | succ k ih => rw [bound]; omega
  | succ n ih =>
    let v := if k = 0 then 0 else bound n (k-1)
    have hv : v ≤ bound n k := by
      cases k with
      | zero => simp [v]
      | succ k => simp [v, bound]
    have eq : bound (n+1) k = 3 * bound n k + v := by
      cases k with
      | zero => simp [bound, v, pow_succ, Nat.mul_comm]
      | succ k => simpa [v] using recurrence n k
    rw [eq, count]
    refine le_trans ?_ (three (plan past).1 (plan past).2 _ _ hv)
    have hb (i j : Bool) : (if wins (plan past).1 (plan past).2 i j then
        count plan n ((i,j)::past) k else if k = 0 then 0 else
        count plan n ((i,j)::past) (k-1)) ≤
        if wins (plan past).1 (plan past).2 i j then bound n k else v := by
      unfold v
      split
      · apply ih
      · split
        · exact le_rfl
        · apply ih
    exact Nat.add_le_add (Nat.add_le_add (Nat.add_le_add (hb _ _) (hb _ _)) (hb _ _)) (hb _ _)

def same : Plan := fun _ => (fun _ => false, fun _ => false)

theorem attainable (n k : ℕ) (past : History) :
    count same n past k = bound n k := by
  induction n generalizing past k with
  | zero =>
    rw [count]
    induction k with
    | zero => rfl
    | succ k ih =>
      rw [bound, ← ih]
      simp [term, Nat.choose_eq_zero_of_lt (Nat.succ_pos k)]
  | succ n ih =>
    rw [count]
    cases k with
    | zero =>
      simp only [four, ih]
      simp [wins, same, bound, pow_succ]
      ring
    | succ k =>
      rw [recurrence]
      simp only [four, ih]
      simp [wins, same]
      ring

def fast (n : ℕ) : ℕ → ℕ
  | 0 => 3^n
  | k+1 => fast n k + (n.factorial / ((k+1).factorial * (n-(k+1)).factorial)) * 3^(n-(k+1))

theorem fast_eq (n k : ℕ) (hk : k ≤ n) : bound n k = fast n k := by
  induction k with
  | zero => rfl
  | succ k ih =>
    rw [bound, fast, ih (by omega)]
    unfold term
    rw [Nat.choose_eq_factorial_div_factorial hk]

set_option maxRecDepth 4000 in
set_option maxHeartbeats 2000000 in
theorem tail_interval :
    39077 * 4^245 < 1000000 * bound 245 49 ∧ 1000000 * bound 245 49 < 39078 * 4^245 := by
  rw [fast_eq 245 49 (by decide)]
  decide +kernel

theorem hensen (plan : Plan) :
    1000000 * count plan 245 [] (245-196) < 39078 * 4^245 :=
  lt_of_le_of_lt (Nat.mul_le_mul_left _ (adaptive plan 245 [] 49)) tail_interval.2

end LeanMath.Trials
