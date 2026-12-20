import LeanMath.References

namespace LeanMath.Sampling
noncomputable section
open Real Filter Topology Set

def ramp (u : ℝ) := (max u 0)^2

theorem ramp_deriv (x : ℝ) : HasDerivAt ramp (2 * max x 0) x := by
  rcases lt_trichotomy x 0 with h | h | h
  · rw [max_eq_right h.le,mul_zero]
    apply (hasDerivAt_const x (0:ℝ)).congr_of_eventuallyEq
    filter_upwards [gt_mem_nhds h] with u hu
    simp [ramp, max_eq_right (le_of_lt hu)]
  · subst x
    simp only [max_self, mul_zero]
    rw [hasDerivAt_iff_tendsto_slope_zero]
    have ht : Tendsto (fun t : ℝ => max t 0) (𝓝[≠] 0) (𝓝 0) :=
      (show Continuous (fun t : ℝ => max t 0) from continuous_id.max continuous_const).continuousAt
        |>.continuousWithinAt (s := {0}ᶜ) (x := 0)
    apply ht.congr'
    filter_upwards [self_mem_nhdsWithin] with t ht'
    have hn : t ≠ 0 := ht'
    simp only [zero_add, ramp, max_self, ne_eq, OfNat.ofNat_ne_zero, not_false_eq_true,
      zero_pow, sub_zero, smul_eq_mul]
    rcases hn.lt_or_gt with h | h
    · simp [max_eq_right h.le]
    · rw [max_eq_left h.le]
      field_simp
  · rw [max_eq_left h.le]
    have hd : HasDerivAt (fun u : ℝ => u^2) (2*x) x := by
      simpa using! (hasDerivAt_id' x).pow 2
    apply hd.congr_of_eventuallyEq
    filter_upwards [lt_mem_nhds h] with u hu
    exact congrArg (fun z : ℝ => z^2) (max_eq_left (le_of_lt hu))

def pulse (c d a t : ℝ) := a * ramp (d^2 - (t-c)^2)
def speed (c d a t : ℝ) := -4 * a * (t-c) * max (d^2 - (t-c)^2) 0

theorem pulse_deriv (c d a t : ℝ) : HasDerivAt (pulse c d a) (speed c d a t) t := by
  have h : HasDerivAt (fun u : ℝ => d^2-(u-c)^2) (-(2*(t-c))) t := by
    simpa using! (hasDerivAt_const t (d^2)).sub (((hasDerivAt_id' t).sub_const c).pow 2)
  convert ((ramp_deriv _).comp t h).const_mul a using 1
  · rfl
  unfold speed
  ring

theorem speed_bound (c d a t : ℝ) (hd : 0 < d) (ha : 0 < a) :
    |speed c d a t| ≤ 4*a*d^3 := by
  unfold speed
  by_cases h : d ≤ |t-c|
  · have hn : d^2 - (t-c)^2 ≤ 0 := by nlinarith [sq_abs (t-c)]
    rw [max_eq_right hn, mul_zero, abs_zero]
    positivity
  · have hp : 0 ≤ d^2 - (t-c)^2 := by nlinarith [sq_abs (t-c), abs_nonneg (t-c)]
    simp only [max_eq_left hp, abs_mul, abs_neg, abs_of_pos ha, abs_of_nonneg hp,
      abs_of_pos (by norm_num : (0:ℝ)<4)]
    calc
      _ ≤ 4*a*d*d^2 := by
        gcongr
        · exact (lt_of_not_ge h).le
        · exact sub_le_self _ (sq_nonneg _)
      _ = _ := by ring

/-- Any omitted open interval hides a C¹ phase deviation with arbitrarily
small angular speed. Both position and velocity agree at every sample. -/
theorem invisible (D : Set ℝ) (hd : ¬ Dense D) (ε : ℝ) (he : 0 < ε) :
    ∃ f v : ℝ → ℝ, (∀ t, HasDerivAt f (v t) t) ∧ Continuous v ∧
      (∀ t, |v t| < ε) ∧ (∀ t ∈ D, f t = 0 ∧ v t = 0) ∧
      ∃ t, 0 < f t ∧ f t < π := by
  rw [Metric.dense_iff] at hd
  push Not at hd
  obtain ⟨c,d,h,empty⟩ := hd
  let a := min (π/(2*d^4)) (ε/(8*d^3))
  have ha : 0 < a := by unfold a; have := pi_pos; positivity
  refine ⟨pulse c d a, speed c d a, pulse_deriv _ _ _, ?_, ?_, ?_, ?_⟩
  · unfold speed
    fun_prop
  · intro t
    have hu := (le_div_iff₀ (by positivity : 0 < 8*d^3)).mp
      (show a ≤ ε/(8*d^3) from min_le_right _ _)
    linarith [speed_bound c d a t h ha]
  · intro t ht
    have hi : d ≤ |t-c| := by
      by_contra! bad
      have hr : t ∈ Metric.ball c d ∩ D := ⟨Metric.mem_ball.mpr (by rwa [Real.dist_eq]),ht⟩
      rw [empty] at hr
      exact hr
    have hn : d^2-(t-c)^2 ≤ 0 := by nlinarith [sq_abs (t-c)]
    simp [pulse,ramp,speed,max_eq_right hn]
  · refine ⟨c, ?_⟩
    have hu := (le_div_iff₀ (by positivity : 0 < 2*d^4)).mp
      (show a ≤ π/(2*d^4) from min_le_left _ _)
    rw [pulse, ramp, sub_self, show (0:ℝ)^2 = 0 by norm_num, sub_zero, max_eq_left (sq_nonneg _)]
    constructor
    · positivity
    · linarith [pi_pos]

theorem reconstruction (D : Set ℝ) :
    Dense D ↔ ∀ f g : ℝ → ℝ, Differentiable ℝ f → Differentiable ℝ g →
      EqOn f g D → EqOn (deriv f) (deriv g) D → f = g := by
  constructor
  · intro hd f g hf hg h _
    exact funext (fun t => h.closure hf.continuous hg.continuous (hd t))
  · intro h
    by_contra hd
    obtain ⟨f,v,hf,_,_,hs,t,ht,_⟩ := invisible D hd 1 zero_lt_one
    have eq := h f (fun _ => 0) (fun t => (hf t).differentiableAt)
      (differentiable_const _) (fun _ hx => (hs _ hx).1) (fun x hx => by
        rw [(hf x).deriv, (hs x hx).2, deriv_const])
    rw [eq] at ht
    exact lt_irrefl _ ht

end
end LeanMath.Sampling
