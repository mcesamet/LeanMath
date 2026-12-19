import Mathlib.Analysis.SpecialFunctions.Trigonometric.Basic
import Mathlib.Analysis.SpecialFunctions.Exp
import Mathlib.Data.Nat.Choose.Sum
import Mathlib.Tactic.Ring
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.NormNum
import Mathlib.Tactic.Positivity

/-!
Soundness rules for LeanMathEngine. Model equalities are over the reals and
the finite event algebra uses exact rational arithmetic. Independence and
the supplied rates are modeling assumptions, not observations.
-/
namespace LeanMath.Engine

open Finset

def binSpec (n k : ℕ) (p : ℝ) : ℝ :=
  p^k * (1-p)^(n-k) * ((n.factorial / (k.factorial * (n-k).factorial) : ℕ) : ℝ)

def binFast (n k : ℕ) (p : ℝ) : ℝ :=
  p^k * (1-p)^(n-k) * (n.choose (min k (n-k)) : ℝ)

theorem binCorrect (n k : ℕ) (p : ℝ) (hk : k ≤ n) :
    binSpec n k p = binFast n k p := by
  unfold binSpec binFast
  rw [← Nat.choose_eq_factorial_div_factorial hk]
  rcases le_total k (n-k) with h | h
  · rw [min_eq_left h]
  · rw [min_eq_right h, Nat.choose_symm hk]

theorem binTotal (n : ℕ) (p : ℝ) :
    ∑ k ∈ range (n+1), binFast n k p = 1 := by
  calc
    _ = ∑ k ∈ range (n+1), p^k * (1-p)^(n-k) * (n.choose k : ℝ) := by
      apply sum_congr rfl
      intro k hk
      have h : k ≤ n := Nat.le_of_lt_succ (mem_range.mp hk)
      rw [← binCorrect n k p h, binSpec, Nat.choose_eq_factorial_div_factorial h]
    _ = 1 := by rw [← add_pow, add_sub_cancel, one_pow]

theorem binBounds (n k : ℕ) (p : ℝ) (hk : k ≤ n) (hp : 0 ≤ p) (hu : p ≤ 1) :
    0 ≤ binFast n k p ∧ binFast n k p ≤ 1 := by
  have hn : ∀ i, 0 ≤ binFast n i p := by
    intro i
    have : 0 ≤ 1-p := sub_nonneg.mpr hu
    unfold binFast
    positivity
  exact ⟨hn k, (single_le_sum (f := fun i => binFast n i p)
    (fun i _ => hn i) (mem_range.mpr (Nat.lt_succ_of_le hk))).trans_eq (binTotal n p)⟩

noncomputable def poissonSpec (r : ℝ) (k : ℕ) := r^k / (Real.exp r * (k.factorial : ℝ))
noncomputable def poissonFast (r : ℝ) (k : ℕ) := Real.exp (-r) * r^k / (k.factorial : ℝ)
theorem poissonCorrect (r : ℝ) (k : ℕ) (hr : 0 < r) :
    poissonSpec r k = poissonFast r k ∧ 0 ≤ poissonFast r k := by
  unfold poissonFast poissonSpec
  constructor
  · rw [Real.exp_neg, div_eq_mul_inv, div_eq_mul_inv, mul_inv_rev]
    ring
  · positivity

noncomputable def normalSpec (m s x : ℝ) :=
  Real.exp (-((x-m)^2 / (2*s^2))) / (s * Real.sqrt (2*Real.pi))
noncomputable def normalFast (m s x : ℝ) :=
  Real.exp (-(((x-m)/s)^2 / 2)) / (s * Real.sqrt (2*Real.pi))
theorem normalCorrect (m s x : ℝ) (hs : 0 < s) :
    normalSpec m s x = normalFast m s x ∧ 0 < normalFast m s x := by
  unfold normalSpec normalFast
  constructor
  · have eq : (x-m)^2 / (2*s^2) = ((x-m)/s)^2 / 2 := by field_simp
    rw [eq]
  · positivity

noncomputable def jointSpec (r x y : ℝ) :=
  Real.exp (-((x^2-2*r*x*y+y^2)/(2*(1-r^2)))) / (2 * Real.pi * Real.sqrt (1-r^2))
noncomputable def jointFast (r x y : ℝ) :=
  Real.exp (-(((x-r*y)^2/(1-r^2)+y^2)/2)) / (2 * Real.pi * Real.sqrt (1-r^2))
theorem jointCorrect (r x y : ℝ) (hd : 0 < 1-r^2) :
    jointSpec r x y = jointFast r x y ∧ 0 < jointFast r x y := by
  have eq : (x^2-2*r*x*y+y^2)/(2*(1-r^2)) = ((x-r*y)^2/(1-r^2)+y^2)/2 := by
    field_simp
    ring
  unfold jointSpec jointFast
  rw [eq]
  exact ⟨rfl, by positivity⟩

noncomputable def bayesSpec (p a b : ℝ) := p*a / (p*a+(1-p)*b)
noncomputable def bayesFast (p a b : ℝ) := p*a / (b+p*(a-b))
theorem bayesCorrect (p a b : ℝ) (hp : 0 ≤ p) (hu : p ≤ 1)
    (ha : 0 ≤ a) (hb : 0 ≤ b) (hd : 0 < p*a+(1-p)*b) :
    bayesSpec p a b = bayesFast p a b ∧ 0 ≤ bayesFast p a b ∧ bayesFast p a b ≤ 1 := by
  unfold bayesSpec bayesFast
  rw [show b+p*(a-b) = p*a+(1-p)*b by ring]
  refine ⟨rfl, div_nonneg (mul_nonneg hp ha) hd.le, (div_le_iff₀ hd).mpr ?_⟩
  rw [one_mul]
  exact le_add_of_nonneg_right (mul_nonneg (sub_nonneg.mpr hu) hb)

def geomSpec (p : ℝ) (k : ℕ) := (1-p)^k - (1-p)^(k+1)
def geomFast (p : ℝ) (k : ℕ) := (1-p)^k*p
theorem geomCorrect (p : ℝ) (k : ℕ) (hp : 0 ≤ p) (hu : p ≤ 1) :
    geomSpec p k = geomFast p k ∧ 0 ≤ geomFast p k ∧ geomFast p k ≤ 1 := by
  have h : 0 ≤ 1-p := sub_nonneg.mpr hu
  unfold geomSpec geomFast
  refine ⟨by rw [pow_succ]; ring, mul_nonneg (pow_nonneg h _) hp, ?_⟩
  exact (mul_le_of_le_one_left hp (pow_le_one₀ h (by linarith))).trans hu

/-- An algorithm carries its reference value, rewritten value and soundness evidence. -/
structure Event where
  spec : ℚ
  fast : ℚ
  same : spec = fast
  lo : 0 ≤ fast
  hi : fast ≤ 1

namespace Event

def atom (x : ℚ) (hl : 0 ≤ x) (hu : x ≤ 1) : Event := ⟨x,x,rfl,hl,hu⟩

def flip (x : Event) : Event :=
  ⟨1-x.spec, 1-x.fast, by rw [x.same], sub_nonneg.mpr x.hi, sub_le_self _ x.lo⟩

def both (x y : Event) : Event :=
  ⟨x.spec*y.spec, x.fast*y.fast, by rw [x.same,y.same],
   mul_nonneg x.lo y.lo, (mul_le_of_le_one_right x.lo y.hi).trans x.hi⟩

def either (x y : Event) : Event where
  spec := x.spec + y.spec - x.spec*y.spec
  fast := x.fast + (1-x.fast)*y.fast
  same := by rw [x.same,y.same]; ring
  lo := add_nonneg x.lo (mul_nonneg (sub_nonneg.mpr x.hi) y.lo)
  hi := by
    have := mul_le_of_le_one_right (sub_nonneg.mpr x.hi) y.hi
    linarith

def blend (x y w : Event) : Event where
  spec := w.spec*x.spec + (1-w.spec)*y.spec
  fast := y.fast + w.fast*(x.fast-y.fast)
  same := by rw [x.same, y.same, w.same]; ring
  lo := by
    have h := add_nonneg (mul_nonneg w.lo x.lo) (mul_nonneg (sub_nonneg.mpr w.hi) y.lo)
    linarith
  hi := by
    have h := mul_le_of_le_one_right w.lo x.hi
    have g := mul_le_of_le_one_right (sub_nonneg.mpr w.hi) y.hi
    linarith

def product (x : ℚ) : ℕ → ℚ
  | 0 => 1
  | n+1 => product x n * x

theorem product_eq (x : ℚ) (n : ℕ) : product x n = x^n := by
  induction n with
  | zero => simp [product]
  | succ n ih => rw [product, ih, pow_succ]

def every (x : Event) (n : ℕ) : Event :=
  ⟨product x.spec n, x.fast^n, by rw [product_eq, x.same],
    pow_nonneg x.lo _, pow_le_one₀ x.lo x.hi⟩

def anyOf (x : Event) (n : ℕ) : Event := (x.flip.every n).flip

/-- A and its complement partition the evidence. Conditioning requires
positive evidence, even when one of the two branches has zero mass. -/
def posterior (p a b : Event)
    (hd : 0 < p.fast*a.fast + (1-p.fast)*b.fast) : Event where
  spec := p.spec*a.spec / (p.spec*a.spec + (1-p.spec)*b.spec)
  fast := p.fast*a.fast / (b.fast + p.fast*(a.fast-b.fast))
  same := by
    rw [p.same, a.same, b.same]
    rw [show b.fast + p.fast*(a.fast-b.fast) =
      p.fast*a.fast + (1-p.fast)*b.fast by ring]
  lo := by
    rw [show b.fast + p.fast*(a.fast-b.fast) =
      p.fast*a.fast + (1-p.fast)*b.fast by ring]
    exact div_nonneg (mul_nonneg p.lo a.lo) hd.le
  hi := by
    rw [show b.fast + p.fast*(a.fast-b.fast) =
      p.fast*a.fast + (1-p.fast)*b.fast by ring]
    apply (div_le_iff₀ hd).mpr
    rw [one_mul]
    exact le_add_of_nonneg_right (mul_nonneg (sub_nonneg.mpr p.hi) b.lo)

theorem sound (x : Event) : x.spec = x.fast ∧ 0 ≤ x.fast ∧ x.fast ≤ 1 :=
  ⟨x.same, x.lo, x.hi⟩

end Event
end LeanMath.Engine