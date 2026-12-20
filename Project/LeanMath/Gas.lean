import LeanMath.References

/-! Reduced units, one radial degree of freedom and unit reduced mass.
Only positive separations are physically interpreted. The numerical method
is a discrete model, not a claim of zero integration error. -/
namespace LeanMath.Gas

open MeasureTheory Set

noncomputable def potential (r : ℝ) : ℝ := 4 * (1/r^12 - 1/r^6)

noncomputable def force (r : ℝ) : ℝ := 24 * (2 - r^6) / r^13

theorem gradient (r : ℝ) (hr : 0 < r) :
    HasDerivAt potential (-force r) r := by
  have hd := hasDerivAt_id' r
  have hc := hasDerivAt_const r (1:ℝ)
  have h := ((hc.div (hd.pow 12) (by simpa using pow_ne_zero 12 hr.ne')).sub
    (hc.div (hd.pow 6) (by simpa using pow_ne_zero 6 hr.ne'))).const_mul 4
  convert h using 1
  · rfl
  simp only [force, Pi.pow_apply]
  field_simp
  ring

theorem well (r : ℝ) (hr : 0 < r) :
    -1 ≤ potential r ∧ (potential r = -1 ↔ r^6 = 2) ∧ (force r = 0 ↔ r^6 = 2) := by
  have he : potential r + 1 = ((r^6-2)/r^6)^2 := by
    unfold potential
    field_simp
    ring
  refine ⟨by nlinarith [sq_nonneg ((r^6-2)/r^6)], ?_, ?_⟩
  · rw [← add_eq_zero_iff_eq_neg, he]
    simp [div_eq_zero_iff, hr.ne', sub_eq_zero]
  · simp [force, div_eq_zero_iff, hr.ne', sub_eq_zero]
    exact eq_comm

abbrev State := ℝ × ℝ

noncomputable def kick (h : ℝ) (s : State) : State := (s.1, s.2 + (h/2)*force s.1)

noncomputable def drift (h : ℝ) (s : State) : State := (s.1 + h*s.2, s.2)

noncomputable def step (h : ℝ) (s : State) := kick h (drift h (kick h s))

theorem undo_kick (h : ℝ) (s : State) : kick (-h) (kick h s) = s := by
  ext <;> simp [kick]
  ring

theorem undo_drift (h : ℝ) (s : State) : drift (-h) (drift h s) = s := by
  ext <;> simp [drift]

theorem reversible (h : ℝ) (s : State) : step (-h) (step h s) = s := by
  rw [step, step, undo_kick, undo_drift, undo_kick]

theorem replay (h : ℝ) (s : State) (n : ℕ) : (step (-h))^[n] ((step h)^[n] s) = s := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [Function.iterate_succ_apply, Function.iterate_succ_apply' (step h), reversible, ih]

theorem stationary (r h : ℝ) (hr : 0 < r) (he : r^6 = 2) (n : ℕ) :
    (step h)^[n] (r,0) = (r,0) := by
  have hf := (well r hr).2.2.mpr he
  induction n with
  | zero => rfl
  | succ n ih => rw [Function.iterate_succ_apply', ih]; simp [step, drift, kick, hf]

theorem unseen_velocity (r h u v : ℝ) (ht : h ≠ 0) (hv : u ≠ v) :
    (step h (r,u)).1 ≠ (step h (r,v)).1 := by
  simp [step, drift, kick, ht, hv]

/-- A positive-separation example. Even the potential energy and the speed agree. -/
theorem opposite_motion :
    potential 1 + (1:ℝ)^2/2 = potential 1 + (-1:ℝ)^2/2 ∧
    (step (1/12) (1,1)).1 = 7/6 ∧ (step (1/12) (1,-1)).1 = 1 := by
  norm_num [step, drift, kick, force]

/-- The stochastic survival model uses a conditional chance of one half
per half-life interval. The deterministic alternative uses a uniform seed. -/
noncomputable def survival (n : ℕ) : ℝ := (1/2:ℝ)^n

noncomputable def alive (n : ℕ) := Ico (0:ℝ) (survival n)

theorem threshold_mass (n : ℕ) : volume.real (alive n) = survival n := by
  have h : 0 ≤ survival n := by unfold survival; positivity
  simp [alive, Measure.real_def, ENNReal.toReal_ofReal h]

theorem irreversible_decay (n : ℕ) : alive (n+1) ⊆ alive n := by
  apply Ico_subset_Ico le_rfl
  unfold survival
  rw [pow_succ]
  have h : 0 ≤ (1/2:ℝ)^n := by positivity
  linarith

theorem survival_ratio (n : ℕ) :
    volume.real (alive (n+1) ∩ alive n) / volume.real (alive n) = 1/2 := by
  rw [inter_eq_left.mpr (irreversible_decay n), threshold_mass, threshold_mass]
  unfold survival
  rw [pow_succ, mul_div_cancel_left₀ _ (by positivity)]

theorem half_life_equivalence (p : ℕ → ℝ) (start : p 0 = 1)
    (law : ∀ n, p (n+1) = p n * (1/2)) (n : ℕ) :
    p n = volume.real (alive n) := by
  rw [threshold_mass]
  unfold survival
  induction n with
  | zero => simpa using start
  | succ n ih => rw [law, ih, pow_succ]

end LeanMath.Gas
