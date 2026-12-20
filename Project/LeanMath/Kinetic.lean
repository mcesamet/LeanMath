import LeanMath.Foundations

/-! An inverse problem, not a postulate of orthodox quantum mechanics.
Test the candidate cap E[|v|² | q] ≤ |∇ψ(q)|² / |ψ(q)|² at positive density. -/
namespace LeanMath.Kinetic
open LeanMath.Vortex LeanMath.Pilot LeanMath.Foundations
noncomputable section

def squares (a b : ℝ → ℝ) (x : ℝ) := (deriv a x)^2 + (deriv b x)^2

def gradientSq (t x y : ℝ) :=
  squares (fun s => waveR t s y) (fun s => waveI t s y) x +
  squares (waveR t x) (waveI t x) y

theorem invariant (t x : ℝ) {a b : ℝ → ℝ} (ha : DifferentiableAt ℝ a x)
    (hb : DifferentiableAt ℝ b x) :
    squares (fun u => a u*Real.cos t + b u*Real.sin t)
      (fun u => b u*Real.cos t - a u*Real.sin t) x = squares a b x := by
  have h₁ := ((ha.hasDerivAt.mul_const (Real.cos t)).add (hb.hasDerivAt.mul_const (Real.sin t))).deriv
  have h₂ := ((hb.hasDerivAt.mul_const (Real.cos t)).sub (ha.hasDerivAt.mul_const (Real.sin t))).deriv
  change deriv (fun u => a u*Real.cos t + b u*Real.sin t) x = _ at h₁
  change deriv (fun u => b u*Real.cos t - a u*Real.sin t) x = _ at h₂
  unfold squares
  rw [h₁,h₂]
  linear_combination ((deriv a x)^2 + (deriv b x)^2) * Real.sin_sq_add_cos_sq t

theorem gradient_value (t x y : ℝ) :
    gradientSq t x y = (1+(radius x y-1)^2)*envelope x y := by
  have hx := (de x).mul_const (g y)
  have hy := (dg x).mul_const (excited y)
  have hu := (dg y).const_mul (excited x)
  have hv := (de y).const_mul (g x)
  unfold gradientSq waveR waveI re im
  rw [invariant _ _ hx.differentiableAt hy.differentiableAt,
    invariant _ _ hu.differentiableAt hv.differentiableAt]
  unfold squares
  rw [hx.deriv,hy.deriv,hu.deriv,hv.deriv]
  unfold excited envelope radius
  ring

def cap (p : ℝ × ℝ) (t : ℝ) := gradientSq t p.1 p.2 / rho p.1 p.2

def allowance (p : ℝ × ℝ) := cap p 0 - norm2 (velocity p 0)

theorem guided_speed (p : ℝ × ℝ) (hp : 0 < norm2 p) : norm2 (velocity p 0) = 1 / norm2 p := by
  unfold velocity norm2 radius
  unfold norm2 radius at hp
  field_simp
  ring

theorem gap (p : ℝ × ℝ) (hp : 0 < norm2 p) (t : ℝ) :
    cap p t - norm2 (velocity p 0) = (norm2 p - 1)^2 / norm2 p := by
  have hn : envelope p.1 p.2 ≠ 0 := by unfold envelope g; positivity
  rw [guided_speed p hp, cap, gradient_value, rho]
  unfold norm2 at *
  field_simp
  ring

theorem nonnegative (p : ℝ × ℝ) (hp : 0 < norm2 p) : 0 ≤ allowance p := by
  rw [allowance, gap p hp]
  positivity

theorem binding (p : ℝ × ℝ) (hp : 0 < norm2 p) : allowance p = 0 ↔ norm2 p = 1 := by
  simp [allowance, gap p hp,div_eq_zero_iff,hp.ne',sub_eq_zero]

/-- The excess-speed constraint used in Fits is precisely the proposed cap. -/
theorem budget_iff (p : ℝ × ℝ) (hp : 0 < norm2 p) (w z t : ℝ) :
    norm2 p * ((w^2+z^2)/2 - (1/norm2 p)^2) ≤ allowance p ↔
      norm2 p * (w^2+z^2)/2 ≤ cap p t := by
  have he : allowance p = cap p t - 1/norm2 p := by
    rw [allowance, gap p hp, ← guided_speed p hp, gap p hp]
  have h₁ : norm2 p * (1/norm2 p)^2 = 1/norm2 p := by field_simp
  rw [he, mul_sub, h₁, sub_le_sub_iff_right, mul_div_assoc]

/-- Sharp criterion in the two-branch model for the positive gradient cap. -/
theorem shell_test (p : ℝ × ℝ) (hp : 0 < norm2 p) (D : Set ℝ) (start : 0 ∈ D) :
    (∀ u v w z, Fits p D (allowance p) u v w z → Fixed {u,v} present) ↔
      Dense D ∨ norm2 p = 1 := by
  rw [reverse_verdict p hp D start _ (nonnegative p hp), binding p hp]

theorem density_peak (x y : ℝ) :
    (∀ a b, rho a b ≤ rho x y) ↔ radius x y = 1 := by
  have expr (u v : ℝ) : rho u v = radius u v * Real.exp (-(radius u v)) := by
    unfold rho envelope g radius
    rw [← Real.exp_add, pow_two (Real.exp _), ← Real.exp_add]
    ring_nf
  have best (u v : ℝ) : rho u v ≤ Real.exp (-1) := by
    rw [expr, ← le_div_iff₀ (Real.exp_pos _), ← Real.exp_sub]
    linarith [Real.add_one_le_exp (-1 - -radius u v)]
  constructor
  · intro h
    by_contra bad
    have hb := h 1 0
    have h₀ : rho 1 0 = Real.exp (-1) := by rw [expr]; norm_num [radius]
    rw [h₀, expr, ← div_le_iff₀ (Real.exp_pos _), ← Real.exp_sub] at hb
    have hne : -1 - -radius x y ≠ 0 := by intro he; apply bad; linarith
    linarith [Real.add_one_lt_exp hne]
  · intro h a b
    rw [expr x y,h,one_mul]
    exact best a b

/-- The location of the peak is defined entirely by the observed Born density. -/
theorem peak_iff (p : ℝ × ℝ) (hp : 0 < norm2 p) (D : Set ℝ) (start : 0 ∈ D) (hd : ¬Dense D) :
    (∀ u v w z, Fits p D (allowance p) u v w z → Fixed {u,v} present) ↔
      ∀ x y, rho x y ≤ rho p.1 p.2 := by
  rw [shell_test p hp D start, or_iff_right hd, density_peak]
  rfl

/-- The concrete phase pulse in the reader. Time is measured in oscillator units. -/
def amplitude (p : ℝ × ℝ) := 2 * |norm2 p - 1| / norm2 p
def offset (p : ℝ × ℝ) := Sampling.pulse (1/2) (1/2) (amplitude p)
def rate (p : ℝ × ℝ) := Sampling.speed (1/2) (1/2) (amplitude p)
def sampled := {t : ℝ | t ≤ 0 ∨ 1 ≤ t}

theorem demo (p : ℝ × ℝ) (hp : 0 < norm2 p) :
    Fits p sampled (allowance p) (branch p (offset p)) (branch p (-offset p))
      (fun t => 1/norm2 p + rate p t) (fun t => 1/norm2 p + -rate p t) := by
  have hd : ∀ t, HasDerivAt (offset p) (rate p t) t := Sampling.pulse_deriv _ _ _
  have hc : Continuous (rate p) := by unfold rate Sampling.speed; fun_prop
  refine ⟨branch_spin _ _ _ hd,branch_spin p (-offset p) (-rate p) (fun t => (hd t).neg),
    ⟨continuous_const.add hc,continuous_const.add hc.neg⟩,?_,?_,?_⟩
  · intro t h
    have hn : (1/2:ℝ)^2 - (t-1/2)^2 ≤ 0 := by
      rcases h with h|h <;> nlinarith
    simp only [branch, orbit, offset, rate, Sampling.pulse, Sampling.ramp, Sampling.speed,
      max_eq_right hn, Pi.neg_apply]
    simp
  · intro t
    ring
  · intro t
    have hs : |rate p t| ≤ |norm2 p - 1| / norm2 p := by
      by_cases he : norm2 p = 1
      · simp [rate, Sampling.speed, amplitude, he]
      have ha : 0 < amplitude p := by
        unfold amplitude
        exact div_pos (mul_pos (by norm_num) (abs_pos.mpr (sub_ne_zero.mpr he))) hp
      refine (Sampling.speed_bound (1/2) (1/2) _ t (by norm_num) ha).trans ?_
      unfold amplitude
      exact le_of_eq (by ring)
    have hq := pow_le_pow_left₀ (abs_nonneg _) hs 2
    rw [sq_abs,div_pow,sq_abs] at hq
    have hu := (le_div_iff₀ (pow_pos hp 2)).mp hq
    rw [allowance, gap p hp]
    apply (le_div_iff₀ hp).mpr
    convert hu using 1
    ring

/-- On the binding shell both candidates are exactly the guided solution. -/
theorem recover (p : ℝ × ℝ) (hp : 0 < norm2 p) (D : Set ℝ) (start : 0 ∈ D)
    (peak : ∀ x y, rho x y ≤ rho p.1 p.2)
    {u v w z} (h : Fits p D (allowance p) u v w z) :
    u = orbit p 0 ∧ v = orbit p 0 := by
  have hz := (binding p hp).mpr ((density_peak p.1 p.2).mp peak)
  rw [hz] at h
  have h₁ := h.left
  have h₂ := h.right
  rw [show w = fun _ => 1/norm2 p from funext (fun t => (zero_slack hp h t).1)] at h₁
  rw [show z = fun _ => 1/norm2 p from funext (fun t => (zero_slack hp h t).2)] at h₂
  have hb := (baseline p hp D 0 le_rfl).left
  exact ⟨spin_unique h₁ hb 0 (h.sample 0 start).1,spin_unique h₂ hb 0 (h.sample 0 start).2.1⟩

theorem demo_split (p : ℝ × ℝ) (hp : 1/4 ≤ norm2 p) (hn : norm2 p ≠ 1) :
    branch p (offset p) (1/2) ≠ branch p (-offset p) (1/2) := by
  have h : 0 < norm2 p := by linarith
  have h₁ : offset p (1/2) = |norm2 p - 1| / (8 * norm2 p) := by
    unfold offset Sampling.pulse Sampling.ramp amplitude
    rw [sub_self, show (0:ℝ)^2 = 0 by norm_num, sub_zero, max_eq_left (sq_nonneg _)]
    ring
  have hlo : 0 < offset p (1/2) := by
    rw [h₁]
    exact div_pos (abs_pos.mpr (sub_ne_zero.mpr hn)) (by positivity)
  have hhi : offset p (1/2) < Real.pi := by
    rw [h₁]
    apply lt_of_lt_of_le _ Real.two_le_pi
    · apply (div_lt_iff₀ (by positivity : 0 < 8 * norm2 p)).mpr
      rw [abs_lt]
      constructor <;> linarith
  intro he
  have hs := split_distance p (offset p) (1/2)
  rw [he,sub_self,show norm2 (0:ℝ × ℝ) = 0 by simp [norm2,radius]] at hs
  have hsin := Real.sin_pos_of_pos_of_lt_pi hlo hhi
  exact (by positivity : 0 < 4 * norm2 p * Real.sin (offset p (1/2))^2).ne hs

end
end LeanMath.Kinetic
