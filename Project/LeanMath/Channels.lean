import LeanMath.Virial

/-! Directional jets of a finite orthogonal channel resolution.
All component amplitudes include their square-root weights. -/
namespace LeanMath.Channels
noncomputable section
open Finset

structure Data (D : Type) where
  a : ℝ
  b : ℝ
  da : D → ℝ
  db : D → ℝ

variable {D I : Type}
def ρ (u : Data D) := u.a^2 + u.b^2
def j (u : Data D) (k : D) := u.a*u.db k - u.b*u.da k
def g (u : Data D) (k : D) := u.a*u.da k + u.b*u.db k
def K (u : Data D) (k : D) := (u.da k)^2 + (u.db k)^2
def v (u : Data D) (k : D) := j u k / ρ u

theorem directional (u : Data D) (k : D) :
    (j u k)^2 + (g u k)^2 = ρ u * K u k := by
  unfold j g ρ K
  ring

theorem channel_bound (u : Data D) (k : D) : ρ u * (v u k)^2 ≤ K u k := by
  have h : 0 ≤ ρ u := by unfold ρ; positivity
  rcases h.eq_or_lt with he|he
  · rw [← he,zero_mul]
    unfold K
    positivity
  · unfold v
    field_simp
    nlinarith [directional u k, sq_nonneg (g u k)]

theorem bound [Fintype I] [Fintype D] (f : I → Data D) :
    ∑ i, ρ (f i) * (∑ k, (v (f i) k)^2) ≤ ∑ i, ∑ k, K (f i) k := by
  refine sum_le_sum fun i _ => ?_
  rw [mul_sum]
  exact sum_le_sum fun k _ => channel_bound _ _

/-- The scalar reference specifies the aggregate density, its derivative
and the current. Kinetic energy is not required to match. -/
structure Match [Fintype I] (f : I → Data D) (u : Data D) : Prop where
  mass : ∑ i, ρ (f i) = ρ u
  grad : ∀ k, ∑ i, g (f i) k = g u k
  current : ∀ k, ∑ i, j (f i) k = j u k

def defect (p u : Data D) (k : D) :=
  (p.da k - g u k / ρ u * p.a + v u k * p.b)^2 +
  (p.db k - g u k / ρ u * p.b - v u k * p.a)^2

theorem expansion (p u : Data D) (k : D) :
    defect p u k = K p k - 2*(g u k / ρ u)*g p k - 2*v u k*j p k +
      ((g u k/ρ u)^2 + (v u k)^2)*ρ p := by
  unfold defect K ρ g j
  ring

theorem residual (p u : Data D) (k : D) :
    ρ p * (v p k - v u k)^2 ≤ defect p u k := by
  have h : 0 ≤ ρ p := by unfold ρ; positivity
  rcases h.eq_or_lt with he|he
  · rw [← he,zero_mul]
    unfold defect
    positivity
  · rw [expansion]
    have hq : ρ p * v p k = j p k := by unfold v; field_simp
    have hs : ρ p * (v p k)^2 + (g p k)^2/ρ p = K p k := by
      unfold v
      field_simp
      nlinarith [directional p k]
    have hn : 0 ≤ (g p k - (g u k/ρ u)*ρ p)^2/ρ p := by positivity
    have e : (g p k - (g u k/ρ u)*ρ p)^2/ρ p = (g p k)^2/ρ p -
        2*(g u k/ρ u)*g p k + (g u k/ρ u)^2 * ρ p := by
      field_simp
      ring
    rw [e] at hn
    linear_combination hn + hs - 2 * v u k * hq

variable [Fintype I] {f : I → Data D} {u : Data D}

theorem gap (h : Match f u) (hu : 0 < ρ u) (k : D) :
    ∑ i, defect (f i) u k = (∑ i, K (f i) k) - K u k := by
  simp only [expansion, sum_add_distrib, sum_sub_distrib, ← mul_sum,
    h.mass, h.grad, h.current]
  have he : 2*(g u k/ρ u)*g u k + 2*v u k*j u k -
      ((g u k/ρ u)^2 + (v u k)^2)*ρ u = K u k := by
    unfold v
    field_simp
    nlinarith [directional u k]
  linarith

theorem spread [Fintype D] (h : Match f u) (hu : 0 < ρ u) :
    ∑ i, ρ (f i) * (∑ k, (v (f i) k - v u k)^2) ≤
    (∑ i, ∑ k, K (f i) k) - ∑ k, K u k := by
  simp only [mul_sum]
  rw [sum_comm, sum_comm (f := fun i k => K (f i) k), ← sum_sub_distrib]
  refine sum_le_sum fun k _ => ?_
  rw [← gap h hu k]
  exact sum_le_sum fun i _ => residual _ _ _

theorem rigidity [Fintype D] (h : Match f u) (hu : 0 < ρ u)
    (he : (∑ i, ∑ k, K (f i) k) ≤ ∑ k, K u k)
    (i : I) (hi : 0 < ρ (f i)) (k : D) : v (f i) k = v u k := by
  have hn (p : I) : 0 ≤ ρ (f p) := by unfold ρ; positivity
  have h₁ := (single_le_sum (s := univ) (f := fun p =>
    ρ (f p) * ∑ d, (v (f p) d - v u d)^2)
    (fun p _ => mul_nonneg (hn p) (sum_nonneg (fun _ _ => sq_nonneg _)))
    (mem_univ i)).trans (spread h hu)
  have h₂ := single_le_sum (s := univ) (f := fun d => (v (f i) d - v u d)^2)
    (fun d _ => sq_nonneg _) (mem_univ k)
  by_contra bad
  have hp := mul_pos hi (lt_of_lt_of_le (sq_pos_of_ne_zero (sub_ne_zero.mpr bad)) h₂)
  linarith

/-- The current alone permits unbounded opposite offsets. This is not a
quantum-channel construction. -/
theorem mean_alone (m cap : ℝ) : ∃ a b : ℝ, (a+b)/2 = m ∧ cap < (a^2+b^2)/2 := by
  refine ⟨m+cap+1,m-cap-1,by ring,?_⟩
  nlinarith [sq_nonneg m, sq_nonneg (cap+1/2)]

/-- The constant one in the spread inequality is optimal. Opposite phase
slopes cancel exactly at every value of k. -/
def pair (k : ℝ) (i : Bool) : Data Unit :=
  ⟨1,0,fun _ => 0,fun _ => if i then k else -k⟩
def reference : Data Unit := ⟨Real.sqrt 2,0,fun _ => 0,fun _ => 0⟩

theorem sharp (k : ℝ) :
    Match (pair k) reference ∧
    (∑ i, ρ (pair k i) * (v (pair k i) () - v reference ())^2) = 2*k^2 ∧
    (∑ i, K (pair k i) ()) - K reference () = 2*k^2 := by
  have hr := Real.sq_sqrt (by norm_num : (0:ℝ) ≤ 2)
  refine ⟨⟨?_,?_,?_⟩,?_,?_⟩
  all_goals norm_num [pair, reference, ρ, j, g, v, K, hr]

/-- Exact criterion for the original scalar cap with matched channels.
Only the amplitude-gradient part is available for velocity dispersion. -/
theorem scalar_cap_iff [Fintype D] (h : Match f u) (hu : 0 < ρ u) :
    ((∑ i, ρ (f i) * ∑ k, (v (f i) k)^2) ≤ ∑ k, K u k) ↔
    ((∑ i, ρ (f i) * ∑ k, (v (f i) k - v u k)^2) ≤
      ∑ k, (g u k)^2 / ρ u) := by
  have hj (p : Data D) (k : D) : ρ p * v p k = j p k := by
    by_cases hz : ρ p = 0
    · have hd := directional p k
      rw [hz, zero_mul] at hd
      rw [hz, zero_mul]
      nlinarith [sq_nonneg (g p k)]
    unfold v
    field_simp
  have point (k : D) :
      (∑ i, ρ (f i) * (v (f i) k - v u k)^2) - (g u k)^2 / ρ u =
      (∑ i, ρ (f i) * (v (f i) k)^2) - K u k := by
    have e (p : Data D) : ρ p * (v p k - v u k)^2 =
        ρ p * (v p k)^2 - 2*v u k*j p k + (v u k)^2 * ρ p := by
      rw [← hj p k]
      ring
    simp only [e, sum_add_distrib, sum_sub_distrib, ← mul_sum, h.mass, h.current]
    have ex : 2*v u k*j u k - (v u k)^2 * ρ u + (g u k)^2 / ρ u = K u k := by
      unfold v
      field_simp
      nlinarith [directional u k]
    linarith
  simp only [mul_sum]
  rw [sum_comm, sum_comm (f := fun i k => ρ (f i) * (v (f i) k - v u k)^2)]
  rw [← sub_nonpos, ← sub_nonpos (a := ∑ _, _), ← sum_sub_distrib, ← sum_sub_distrib]
  simp_rw [point]

/-- A free mode A exp(i(kx - k²t/2)) with its real spatial derivatives. -/
def mode (A k t x : ℝ) : Data Unit :=
  let θ := k*x - k^2*t/2
  ⟨A * Real.cos θ, A * Real.sin θ,
   fun _ => -k * (A * Real.sin θ), fun _ => k * (A * Real.cos θ)⟩

theorem mode_space (A k t x : ℝ) :
    HasDerivAt (fun y => (mode A k t y).a) ((mode A k t x).da ()) x ∧
    HasDerivAt (fun y => (mode A k t y).b) ((mode A k t x).db ()) x := by
  have h := ((hasDerivAt_id' x).const_mul k).sub_const (k^2*t/2)
  constructor
  · convert h.cos.const_mul A using 1 <;> simp [mode]; ring
  · convert h.sin.const_mul A using 1 <;> simp [mode]; ring

/-- The real and imaginary parts satisfy the free Schrödinger equation. -/
theorem mode_free (A k t x : ℝ) :
    HasDerivAt (fun r => (mode A k r x).a)
      (-deriv (fun y => (mode A k t y).db ()) x / 2) t ∧
    HasDerivAt (fun r => (mode A k r x).b)
      (deriv (fun y => (mode A k t y).da ()) x / 2) t := by
  have h := (((hasDerivAt_id' t).const_mul (k^2)).div_const 2).const_sub (k*x)
  have ha := ((mode_space A k t x).1.const_mul k).deriv
  have hb := ((mode_space A k t x).2.const_mul (-k)).deriv
  constructor
  · change HasDerivAt _ (-deriv (fun y => k * (mode A k t y).a) x / 2) t
    rw [ha]
    convert h.cos.const_mul A using 1 <;> simp [mode]; ring
  · change HasDerivAt _ (deriv (fun y => -k * (mode A k t y).b) x / 2) t
    rw [hb]
    convert h.sin.const_mul A using 1 <;> simp [mode]; ring

theorem mode_data (A k t x : ℝ) :
    ρ (mode A k t x) = A^2 ∧ g (mode A k t x) () = 0 ∧
    j (mode A k t x) () = k*A^2 ∧ K (mode A k t x) () = k^2*A^2 := by
  have h := Real.sin_sq_add_cos_sq (k*x-k^2*t/2)
  simp only [mode, ρ, g, j, K]
  refine ⟨?_, by ring, ?_, ?_⟩
  · linear_combination A^2 * h
  · linear_combination k * A^2 * h
  · linear_combination k^2 * A^2 * h

def moving (A k t x : ℝ) (i : Bool) := mode A (if i then k else -k) t x
def resting (A t x : ℝ) := mode (Real.sqrt 2 * A) 0 t x

/-- Equal local density, density gradient and current for all space and time
do not imply the scalar cap, even for free solutions. -/
theorem free_violation (A k t x : ℝ) (ha : A ≠ 0) (hk : k ≠ 0) :
    Match (moving A k t x) (resting A t x) ∧
    K (resting A t x) () < ∑ i, ρ (moving A k t x i) * (v (moving A k t x i) ())^2 := by
  have hs := Real.sq_sqrt (by norm_num : (0:ℝ) ≤ 2)
  have hc := mode_data (Real.sqrt 2 * A) 0 t x
  have hp := mode_data A k t x
  have hm := mode_data A (-k) t x
  refine ⟨⟨?_,?_,?_⟩,?_⟩
  all_goals
    simp [moving, resting, v, hc.1, hc.2.1, hc.2.2.1, hc.2.2.2, hp.1, hp.2.1,
      hp.2.2.1, hm.1, hm.2.1, hm.2.2.1, mul_pow, hs, ha]
  ring_nf
  field_simp
  positivity

def ringWeight := 1 / Real.sqrt (4 * Real.pi)

theorem ring_period (A t x : ℝ) :
    moving A 1 t (x + 2 * Real.pi) = moving A 1 t x ∧
    resting A t (x + 2 * Real.pi) = resting A t x := by
  constructor
  · funext i
    cases i
    · have e : -1 * (x + 2 * Real.pi) - (-1:ℝ)^2*t/2 =
          (-1)*x - (-1:ℝ)^2*t/2 - 2*Real.pi := by ring
      simp only [moving, mode, Bool.false_eq_true, ↓reduceIte, e,
        Real.cos_sub_two_pi, Real.sin_sub_two_pi]
    · have e : 1 * (x + 2 * Real.pi) - (1:ℝ)^2*t/2 =
          1*x - (1:ℝ)^2*t/2 + 2*Real.pi := by ring
      simp only [moving, mode, ↓reduceIte, e, Real.cos_add_two_pi, Real.sin_add_two_pi]
  · simp [resting, mode]

/-- A unit-mass counterexample on a periodic interval of length 2π. -/
theorem ring_counterexample (t : ℝ) :
    (∫ x in (0:ℝ)..2*Real.pi, ρ (resting ringWeight t x)) = 1 ∧
    (∀ x, Match (moving ringWeight 1 t x) (resting ringWeight t x) ∧
      K (resting ringWeight t x) () <
        ∑ i, ρ (moving ringWeight 1 t x i) * (v (moving ringWeight 1 t x i) ())^2) := by
  refine ⟨?_, fun x => free_violation _ _ _ x (by unfold ringWeight; positivity) one_ne_zero⟩
  have h (x : ℝ) : ρ (resting ringWeight t x) = 1 / (2 * Real.pi) := by
    rw [resting, (mode_data _ _ _ _).1, mul_pow, Real.sq_sqrt (by norm_num)]
    unfold ringWeight
    rw [div_pow, Real.sq_sqrt (by positivity)]
    field_simp
    ring
  simp_rw [h]
  rw [intervalIntegral.integral_const, sub_zero, smul_eq_mul]
  field_simp

end
end LeanMath.Channels
