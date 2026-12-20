import LeanMath.Vortex
import LeanMath.Sampling

namespace LeanMath.Pilot
open Real Set LeanMath.Vortex
noncomputable section

abbrev Path := ℝ → ℝ × ℝ
def norm2 (p : ℝ × ℝ) := radius p.1 p.2

/-- Angular speed is allowed to vary in time. -/
def Spin (u : Path) (w : ℝ → ℝ) : Prop :=
  ∀ t, HasDerivAt (fun s => (u s).1) (-(u t).2 * w t) t ∧
       HasDerivAt (fun s => (u s).2) ((u t).1 * w t) t

def Guided (u : Path) : Prop :=
  ∀ t, 0 < norm2 (u t) ∧
    HasDerivAt (fun s => (u s).1)
      (jx t (u t).1 (u t).2 / rho (u t).1 (u t).2) t ∧
    HasDerivAt (fun s => (u s).2)
      (jy t (u t).1 (u t).2 / rho (u t).1 (u t).2) t

theorem spin_radius {u : Path} {w : ℝ → ℝ} (h : Spin u w) (t s : ℝ) :
    norm2 (u t) = norm2 (u s) := by
  let f := fun z => norm2 (u z)
  have hf (z : ℝ) : HasDerivAt f 0 z := by
    convert (((h z).1.pow 2).add ((h z).2.pow 2)) using 1
    · rfl
    ring
  exact is_const_of_deriv_eq_zero (fun z => (hf z).differentiableAt)
    (fun z => (hf z).deriv) t s

theorem spin_unique {u v : Path} {w : ℝ → ℝ} (hu : Spin u w) (hv : Spin v w)
    (s : ℝ) (he : u s = v s) : u = v := by
  let d := fun t => ((u t).1 - (v t).1, (u t).2 - (v t).2)
  have hd : Spin d w := by
    intro z
    constructor
    · convert (hu z).1.sub (hv z).1 using 1
      simp only [d]
      ring
    · convert (hu z).2.sub (hv z).2 using 1
      simp only [d]
      ring
  funext t
  have hn := spin_radius hd t s
  simp [norm2, radius, d, he] at hn
  apply Prod.ext
  · nlinarith [sq_nonneg ((u t).2 - (v t).2)]
  · nlinarith [sq_nonneg ((u t).1 - (v t).1)]

def rotate (p : ℝ × ℝ) (a : ℝ) : ℝ × ℝ :=
  (p.1*cos a - p.2*sin a, p.1*sin a + p.2*cos a)

theorem rotation (p : ℝ × ℝ) (a : ℝ) : norm2 (rotate p a) = norm2 p := by
  unfold norm2 radius rotate
  dsimp only
  linear_combination (p.1^2+p.2^2) * sin_sq_add_cos_sq a

theorem spin_rotation (p : ℝ × ℝ) {a w : ℝ → ℝ} (h : ∀ t, HasDerivAt a (w t) t) :
    Spin (fun t => rotate p (a t)) w := by
  intro t
  constructor
  · convert ((h t).cos.const_mul p.1).sub ((h t).sin.const_mul p.2) using 1
    · rfl
    simp only [rotate]
    ring
  · convert ((h t).sin.const_mul p.1).add ((h t).cos.const_mul p.2) using 1
    · rfl
    simp only [rotate]
    ring

theorem guided_spin {u : Path} (h : Guided u) (s : ℝ) :
    Spin u (fun _ => 1 / norm2 (u s)) := by
  have hu : Spin u (fun t => 1 / norm2 (u t)) := by
    intro t
    have ht := (h t).2
    have e := guidance t _ _ (h t).1
    rw [e.1,e.2] at ht
    simpa [norm2, div_eq_mul_inv] using ht
  intro t
  rw [← spin_radius hu t s]
  exact hu t

def orbit (p : ℝ × ℝ) (s t : ℝ) := rotate p ((t-s)/norm2 p)

theorem orbit_guided (p : ℝ × ℝ) (hp : 0 < norm2 p) (s : ℝ) : Guided (orbit p s) := by
  have hs : Spin (orbit p s) (fun _ => 1/norm2 p) := spin_rotation p
    (fun t => ((hasDerivAt_id' t).sub_const s).div_const _)
  intro t
  have he : norm2 (orbit p s t) = norm2 p := rotation _ _
  have hn : 0 < norm2 (orbit p s t) := he.symm ▸ hp
  refine ⟨hn, ?_⟩
  have e := guidance t _ _ hn
  rw [e.1,e.2]
  have hh := hs t
  rw [← he] at hh
  simpa [norm2, div_eq_mul_inv] using hh

/-- Global existence and uniqueness at every non-nodal configuration, for all real times. -/
theorem unique (p : ℝ × ℝ) (hp : 0 < norm2 p) (s : ℝ) :
    ∃! u : Path, Guided u ∧ u s = p := by
  have hs : orbit p s s = p := by simp [orbit,rotate]
  have ho := orbit_guided p hp s
  refine ⟨orbit p s, ⟨ho, hs⟩, ?_⟩
  rintro u ⟨h,hu⟩
  have h₁ := guided_spin h s
  have h₂ := guided_spin ho s
  rw [hu] at h₁
  rw [hs] at h₂
  exact spin_unique h₁ h₂ s (hu.trans hs.symm)

theorem node : ¬ ∃ u : Path, Guided u ∧ u 0 = (0,0) := by
  rintro ⟨u,h,he⟩
  have hp := (h 0).1
  simp [he,norm2,radius] at hp


theorem rho_rotation (p : ℝ × ℝ) (a : ℝ) :
    rho (rotate p a).1 (rotate p a).2 = rho p.1 p.2 := by
  have eq (x y : ℝ) : rho x y = radius x y * exp (-(radius x y)/2)^2 := by
    unfold rho envelope g radius
    rw [← exp_add]
    ring_nf
  rw [eq,eq]
  exact congrArg (fun z => z * exp (-z/2)^2) (rotation p a)

/-- Uniform angular averages are invariant under any phase shift on a fixed shell. -/
theorem average (f : ℝ → ℝ) (hc : Continuous f) (hp : Function.Periodic f (2*π)) (a : ℝ) :
    (∫ x in (0:ℝ)..2*π, f (x+a)) = ∫ x in (0:ℝ)..2*π, f x := by
  rw [intervalIntegral.integral_comp_add_right, zero_add, add_comm (2*π)]
  have h₁ := intervalIntegral.integral_add_adjacent_intervals
    (hc.intervalIntegrable (μ := MeasureTheory.volume) (0:ℝ) a) (hc.intervalIntegrable (μ := MeasureTheory.volume) a (a+2*π))
  have h₂ := intervalIntegral.integral_add_adjacent_intervals
    (hc.intervalIntegrable (μ := MeasureTheory.volume) (0:ℝ) (2*π)) (hc.intervalIntegrable (μ := MeasureTheory.volume) (2*π) (a+2*π))
  have h₃ := intervalIntegral.integral_comp_add_right (a := 0) (b := a) f (2*π)
  simp only [hp _, zero_add] at h₃
  linarith

/-- A velocity field on configuration space, adding angular speed b. -/
def velocity (p : ℝ × ℝ) (b : ℝ) :=
  (-p.2 * (1/norm2 p + b), p.1 * (1/norm2 p + b))

theorem mean_current (t : ℝ) (p : ℝ × ℝ) (hp : 0 < norm2 p) (b : ℝ) :
    let d := rho p.1 p.2
    d*((velocity p b).1 + (velocity p (-b)).1)/2 = jx t p.1 p.2 ∧
    d*((velocity p b).2 + (velocity p (-b)).2)/2 = jy t p.1 p.2 := by
  dsimp only [velocity]
  rw [(flux t _ _).1,(flux t _ _).2]
  unfold rho
  unfold norm2 at *
  constructor <;> field_simp <;> ring

/-- The excess mean squared speed of the two branches over the guided value. -/
theorem excess (p : ℝ × ℝ) (b : ℝ) :
    (norm2 (velocity p b) + norm2 (velocity p (-b)))/2 - norm2 (velocity p 0) =
      norm2 p * b^2 := by
  unfold velocity norm2 radius
  dsimp only
  ring

/-- Reverse inference from a conditional mean and a second-moment upper bound. -/
theorem collapse (u v m : ℝ × ℝ) (h : u + v = m + m)
    (he : norm2 u + norm2 v ≤ 2*norm2 m) : u = m ∧ v = m := by
  have h₁ := congrArg Prod.fst h
  have h₂ := congrArg Prod.snd h
  simp only [Prod.fst_add,Prod.snd_add] at h₁ h₂
  have e₁ : v.1 = 2*m.1 - u.1 := by linarith
  have e₂ : v.2 = 2*m.2 - u.2 := by linarith
  unfold norm2 radius at he
  rw [e₁,e₂] at he
  have a : u.1 = m.1 := by nlinarith [sq_nonneg (u.2-m.2)]
  have b : u.2 = m.2 := by nlinarith [sq_nonneg (u.1-m.1)]
  exact ⟨Prod.ext a b,Prod.ext (by linarith) (by linarith)⟩

def branch (p : ℝ × ℝ) (f : ℝ → ℝ) : Path := fun t => rotate p (t / norm2 p + f t)

theorem branch_spin (p : ℝ × ℝ) (f b : ℝ → ℝ) (hf : ∀ t, HasDerivAt f (b t) t) :
    Spin (branch p f) (fun t => 1/norm2 p + b t) := by
  apply spin_rotation
  intro t
  exact ((hasDerivAt_id' t).div_const _).add (hf t)

theorem split_distance (p : ℝ × ℝ) (f : ℝ → ℝ) (t : ℝ) :
    norm2 (branch p f t - branch p (-f) t) = 4 * norm2 p * sin (f t)^2 := by
  simp only [branch, rotate, norm2, radius, Prod.fst_sub, Prod.snd_sub, Pi.neg_apply,
    cos_add, sin_add, cos_neg, sin_neg]
  linear_combination 4 * (p.1^2+p.2^2) * sin (f t)^2 * sin_sq_add_cos_sq (t / (p.1^2+p.2^2))

/-- Two equally weighted candidate angular fields on the shell of p.
The mean is fixed by the quantum current. δ bounds the excess mean squared
linear speed. A sample fixes both position and instantaneous velocity. -/
structure Fits (p : ℝ × ℝ) (D : Set ℝ) (δ : ℝ) (u v : Path) (w z : ℝ → ℝ) : Prop where
  left : Spin u w
  right : Spin v z
  smooth : Continuous w ∧ Continuous z
  sample : ∀ t ∈ D, u t = orbit p 0 t ∧ v t = orbit p 0 t ∧
    w t = 1/norm2 p ∧ z t = 1/norm2 p
  mean : ∀ t, w t + z t = 2 * (1/norm2 p)
  budget : ∀ t, norm2 p * ((w t ^2 + z t ^2)/2 - (1/norm2 p)^2) ≤ δ

theorem indistinguishable (p : ℝ × ℝ) (hp : 0 < norm2 p)
    (D : Set ℝ) (hd : ¬Dense D) (δ : ℝ) (hδ : 0 < δ) :
    ∃ u v w z, Fits p D δ u v w z ∧ u ≠ v := by
  let ε := √(δ/norm2 p)
  have he : 0 < ε := Real.sqrt_pos.2 (div_pos hδ hp)
  obtain ⟨f,b,hf,hb,hl,hs,t,ht,hπ⟩ := Sampling.invisible D hd ε he
  refine ⟨branch p f,branch p (-f),fun t => 1/norm2 p + b t,
    fun t => 1/norm2 p + -b t, ?_, ?_⟩
  · refine ⟨branch_spin p f b hf, branch_spin p (-f) (-b) (fun t => (hf t).neg),
      ⟨continuous_const.add hb,continuous_const.add hb.neg⟩, ?_, ?_, ?_⟩
    · intro s h
      simp [branch, orbit, (hs s h).1, (hs s h).2]
    · intro s
      ring
    · intro s
      have hu : b s ^2 < δ / norm2 p := by
        rw [← Real.sq_sqrt (div_pos hδ hp).le, ← sq_abs (b s)]
        exact pow_lt_pow_left₀ (hl s) (abs_nonneg _) (by decide)
      linarith [(lt_div_iff₀ hp).mp hu]
  · intro eq
    have ha := split_distance p f t
    rw [eq,sub_self,show norm2 (0:ℝ × ℝ) = 0 by simp [norm2,radius]] at ha
    have hsin := sin_pos_of_pos_of_lt_pi ht hπ
    exact (by positivity : 0 < 4 * norm2 p * sin (f t)^2).ne ha

theorem zero_slack {p : ℝ × ℝ} (hp : 0 < norm2 p)
    {D : Set ℝ} {u v : Path} {w z : ℝ → ℝ} (h : Fits p D 0 u v w z) (t : ℝ) :
    w t = 1/norm2 p ∧ z t = 1/norm2 p := by
  have hl := nonpos_of_mul_nonpos_right (h.budget t) hp
  have hz : z t = 2*(1/norm2 p) - w t := by linarith [h.mean t]
  rw [hz] at hl
  have hw : w t = 1/norm2 p := by nlinarith
  exact ⟨hw, by linarith⟩

/-- Exact inverse criterion for the stated class on any nonzero shell. -/
theorem identifiability (p : ℝ × ℝ) (hp : 0 < norm2 p)
    (D : Set ℝ) (start : 0 ∈ D) (δ : ℝ) (hδ : 0 ≤ δ) :
    (∀ u v w z, Fits p D δ u v w z → u = v) ↔ Dense D ∨ δ = 0 := by
  constructor
  · intro h
    by_contra! bad
    obtain ⟨u,v,w,z,fit,ne⟩ := indistinguishable p hp D bad.1 δ (lt_of_le_of_ne hδ (Ne.symm bad.2))
    exact ne (h u v w z fit)
  · rintro (hd|rfl) u v w z h
    · have hc (x : Path) (r : ℝ → ℝ) (hr : Spin x r) : Continuous x := by
        apply continuous_iff_continuousAt.mpr
        intro t
        exact (hr t).1.continuousAt.prodMk_nhds (hr t).2.continuousAt
      have eq : EqOn u v D := fun t ht => (h.sample t ht).1.trans (h.sample t ht).2.1.symm
      exact funext fun t => eq.closure (hc u w h.left) (hc v z h.right) (hd t)
    · have he : w = z := funext fun t =>
        (zero_slack hp h t).1.trans (zero_slack hp h t).2.symm
      subst z
      exact spin_unique h.left h.right 0 ((h.sample _ start).1.trans (h.sample _ start).2.1.symm)

end
end LeanMath.Pilot
