import LeanMath.Readout

namespace LeanMath.Instability
noncomputable section
open LeanMath.Readout Set MeasureTheory

def y (L x : ℝ) := x^2 / L^2
def packet (L x : ℝ) := x/(1+y L x)^2
def slope (L x : ℝ) := (1 - 4*y L x/(1+y L x))/(1+y L x)^2
def penalty (L x : ℝ) := (slope L x - rational.A.val x * packet L x)^2
def aux (L x : ℝ) := x*(1-y L x)/(1+y L x)^4
def auxD (L x : ℝ) := (1-10*y L x+5*(y L x)^2)/(1+y L x)^5

theorem positive (L x : ℝ) : 0 ≤ y L x := by unfold y; positivity

theorem dy (L x : ℝ) : HasDerivAt (y L) (2*x/L^2) x := by
  simpa using! ((hasDerivAt_id' x).pow 2).div_const (L^2)

theorem derivative (L x : ℝ) : HasDerivAt (packet L) (slope L x) x := by
  have h := positive L x
  convert (hasDerivAt_id' x).fun_div (((dy L x).const_add 1).pow 2)
    (by simp only [Pi.pow_apply]; positivity) using 1
  · rfl
  simp only [slope, Pi.pow_apply]
  field_simp
  unfold y
  ring

theorem auxiliary (L x : ℝ) : HasDerivAt (aux L) (auxD L x) x := by
  have h := positive L x
  convert ((hasDerivAt_id' x).fun_mul ((hasDerivAt_const x (1:ℝ)).sub (dy L x))).fun_div
    (((dy L x).const_add 1).pow 4) (by simp only [Pi.pow_apply]; positivity) using 1
  · rfl
  simp only [auxD, Pi.pow_apply, Pi.sub_apply]
  field_simp
  unfold y
  ring

theorem point_bound (L x : ℝ) :
    penalty L x ≤ 9 * (auxD L x + (11/L^2)*(packet L x)^2) := by
  have h := positive L x
  have h₁ : 0 ≤ 4*y L x/(1+y L x) := by positivity
  have h₂ : 4*y L x/(1+y L x) ≤ 4 := by
    rw [div_le_iff₀ (by positivity)]
    linarith
  have h₃ : 0 ≤ 2*x^2/(1+x^2) := by positivity
  have h₄ : 2*x^2/(1+x^2) ≤ 2 := by
    rw [div_le_iff₀ (by positivity)]
    linarith
  let b := 1 - 4*y L x/(1+y L x) + 2*x^2/(1+x^2)
  have hb : b^2 ≤ 9 := by
    have ha : -3 ≤ b := by unfold b; linarith
    have hc : b ≤ 3 := by unfold b; linarith
    nlinarith
  have he : penalty L x = b^2 / (1+y L x)^4 := by
    unfold penalty slope b packet
    simp only [rational]
    rw [show (4:ℕ) = 2*2 by decide, pow_mul, ← div_pow]
    congr 1
    ring
  have ht : (11/L^2)*(packet L x)^2 = 11*y L x/(1+y L x)^4 := by
    unfold packet
    field_simp
    unfold y
    ring
  rw [he,ht,auxD]
  refine (div_le_div_of_nonneg_right hb (by positivity)).trans ?_
  field_simp
  nlinarith [sq_nonneg (y L x)]

theorem orthogonal (L B : ℝ) :
    (∫ x in -B..B, packet L x * rational.R x) = 0 := by
  let f := fun x => packet L x * rational.R x
  have h := intervalIntegral.integral_comp_neg (a := -B) (b := B) f
  have hn (x : ℝ) : f (-x) = - f x := by simp [f,packet,y,rational]; ring
  simp only [hn, neg_neg, intervalIntegral.integral_neg] at h
  change (∫ x in -B..B, f x) = 0
  linarith

theorem ratio (L B : ℝ) (hL : 0 < L) (hB : L ≤ B) :
    0 < (∫ x in -B..B, packet L x ^2) ∧
    (∫ x in -B..B, penalty L x) ≤ 99/L^2 * (∫ x in -B..B, packet L x ^2) := by
  have hm : Continuous (fun x => packet L x ^2) :=
    (continuous_iff_continuousAt.mpr (fun x => (derivative L x).continuousAt)).pow 2
  have hd : Continuous (auxD L) := by
    unfold auxD y
    fun_prop (disch := intros; positivity)
  have hc : Continuous (penalty L) := by
    unfold penalty slope packet y
    simp only [rational]
    fun_prop (disch := intros; positivity)
  have hb : -B < B := by linarith
  constructor
  · apply intervalIntegral.integral_pos hb hm.continuousOn (fun _ _ => sq_nonneg _)
    refine ⟨B,⟨hb.le,le_rfl⟩,?_⟩
    have : 0 < B := by linarith
    unfold packet y
    positivity
  · have h₁ : Continuous (fun x => 11/L^2 * packet L x ^2) := continuous_const.mul hm
    have h₂ : Continuous (fun x => auxD L x + 11/L^2 * packet L x ^2) := hd.add h₁
    have h₃ : Continuous (fun x => 9*(auxD L x + 11/L^2 * packet L x ^2)) :=
      continuous_const.mul h₂
    have hi := intervalIntegral.integral_mono_on (μ := volume) hb.le
      (hc.intervalIntegrable _ _) (h₃.intervalIntegrable _ _) (fun x _ => point_bound L x)
    rw [intervalIntegral.integral_const_mul, intervalIntegral.integral_add
      (hd.intervalIntegrable _ _) (h₁.intervalIntegrable _ _), intervalIntegral.integral_const_mul,
      intervalIntegral.integral_eq_sub_of_hasDerivAt (fun x _ => auxiliary L x)
        (hd.intervalIntegrable _ _)] at hi
    have hu : 1 ≤ y L B := (le_div_iff₀ (by positivity : 0 < L^2)).mpr (by nlinarith)
    have he : aux L (-B) = -aux L B := by simp [aux,y]; ring
    have hs : aux L B ≤ 0 :=
      div_nonpos_of_nonpos_of_nonneg (mul_nonpos_of_nonneg_of_nonpos
        (by linarith) (sub_nonpos.mpr hu)) (by positivity)
    rw [he] at hi
    rw [show (99:ℝ)/L^2 = 9*(11/L^2) by ring, mul_assoc]
    linarith

theorem arbitrarily_small (ε : ℝ) (he : 0 < ε) :
    ∃ L > 0, ∀ B ≥ L, (∫ x in -B..B, packet L x * rational.R x) = 0 ∧
      (∫ x in -B..B, penalty L x) < ε * (∫ x in -B..B, packet L x ^2) := by
  let L := 1 + 99/ε
  have hl : 0 < L := by unfold L; positivity
  have h₀ : 99/L^2 < ε := by
    rw [div_lt_iff₀ (by positivity)]
    have h₁ : 1 < L := by unfold L; linarith [show (0:ℝ)<99/ε by positivity]
    have h₂ : ε*L = ε+99 := by unfold L; field_simp
    nlinarith [mul_pos he (show 0 < L^2 - L by nlinarith)]
  refine ⟨L,hl,fun B hB => ⟨orthogonal _ _, ?_⟩⟩
  have h := ratio L B hl hB
  exact lt_of_le_of_lt h.2 (mul_lt_mul_of_pos_right h₀ h.1)

end
end LeanMath.Instability
