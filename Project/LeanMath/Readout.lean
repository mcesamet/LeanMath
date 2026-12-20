import LeanMath.Virial

namespace LeanMath.Readout
noncomputable section
open Set MeasureTheory Filter Topology LeanMath.Virial

structure Profile where
  R : ℝ → ℝ
  A : Field
  pos : ∀ x, 0 < R x
  link : ∀ x, HasDerivAt R (A.val x * R x) x

/-- The derivative condition is tested for each real component of a wave. -/
theorem proportional (P : Profile) (j : Jet) (h : ∀ x, j.d x = P.A.val x * j.u x) :
    ∃ c : ℝ, ∀ x, j.u x = c * P.R x := by
  let f := fun x => j.u x / P.R x
  have hd (x : ℝ) : HasDerivAt f 0 x := by
    convert (j.h x).div (P.link x) (P.pos x).ne' using 1

    rw [h x]
    ring
  refine ⟨f 0,fun x => ?_⟩
  have he : f x = f 0 := is_const_of_deriv_eq_zero
    (fun t => (hd t).differentiableAt) (fun t => (hd t).deriv) x 0
  exact (div_eq_iff (P.pos x).ne').mp he

def Follows (P : Profile) (s : Slice) :=
  ∃ a b : ℝ, ∀ x, s.a.u x = a * P.R x ∧ s.b.u x = b * P.R x

theorem follows_iff (P : Profile) (s : Slice) :
    Follows P s ↔ ∀ x, cost s P.A x = 0 := by
  constructor
  · rintro ⟨a,b,h⟩ x
    have matchJet (j : Jet) (c : ℝ) (hh : ∀ y, j.u y = c * P.R y) :
        j.d x = P.A.val x * j.u x := by
      have he := j.h x
      rw [funext hh] at he
      rw [he.unique ((P.link x).const_mul c), hh x]
      ring
    simp [cost, matchJet s.a a (fun y => (h y).1), matchJet s.b b (fun y => (h y).2)]
  · intro h
    have he (x : ℝ) : s.a.d x = P.A.val x * s.a.u x ∧ s.b.d x = P.A.val x * s.b.u x := by
      have hz := h x
      unfold cost at hz
      constructor
      · nlinarith [sq_nonneg (s.b.d x - P.A.val x*s.b.u x)]
      · nlinarith [sq_nonneg (s.a.d x - P.A.val x*s.a.u x)]
    obtain ⟨a,ha⟩ := proportional P s.a (fun x => (he x).1)
    obtain ⟨b,hb⟩ := proportional P s.b (fun x => (he x).2)
    exact ⟨a,b,fun x => ⟨ha x,hb x⟩⟩

variable {ι : Type} [Fintype ι]
def score (P : Profile) (V : Field) (f : ι → Solution V) (t L : ℝ) :=
  ∑ i, readout ((f i).ψ t) V P.A (accel (f i).ψ t) (-L) L

theorem score_eq (P : Profile) (V : Field) (f : ι → Solution V) (t L : ℝ)
    (hi : ∀ i, IntervalIntegrable (signal ((f i).ψ t) V P.A (accel (f i).ψ t)) volume (-L) L) :
    score P V f t L = ∑ i, ∫ x in -L..L, cost ((f i).ψ t) P.A x := by
  exact Finset.sum_congr rfl (fun i _ => physical_window V P.A (f i) t _ _ (hi i))

/-- Full-line certification without an exchange of limits and time derivatives.
Weights are absorbed into the individual wave amplitudes. -/
theorem certify (P : Profile) (V : Field) (f : ι → Solution V) (t : ℝ)
    (hi : ∀ L i, IntervalIntegrable (signal ((f i).ψ t) V P.A (accel (f i).ψ t)) volume (-L) L) :
    Tendsto (score P V f t) atTop (𝓝 0) ↔ ∀ i, Follows P ((f i).ψ t) := by
  constructor
  · intro h i
    rw [follows_iff]
    intro x
    let r := |x|+1
    have hr : 0 < r := by unfold r; positivity
    let c := cost ((f i).ψ t) P.A
    have hn (y : ℝ) : 0 ≤ c y := by unfold c cost; positivity
    have hu : (∫ y in -r..r, c y) ≤ 0 := by
      apply le_of_tendsto_of_tendsto tendsto_const_nhds h
      filter_upwards [eventually_ge_atTop r] with L hL
      rw [score_eq P V f t L (hi L)]
      refine (intervalIntegral.integral_mono_interval (neg_le_neg hL) (by linarith : -r ≤ r) hL
        (Eventually.of_forall hn) ((continuous_cost _ _).intervalIntegrable _ _)).trans ?_
      exact Finset.single_le_sum (f := fun j => ∫ y in -L..L, cost ((f j).ψ t) P.A y)
        (fun j _ => intervalIntegral.integral_nonneg (by linarith)
          (fun _ _ => by unfold cost; positivity)) (Finset.mem_univ i)
    by_contra he
    have hx : x ∈ Icc (-r) r := by
      unfold r
      exact ⟨by linarith [neg_le_abs x],by linarith [le_abs_self x]⟩
    exact hu.not_gt (intervalIntegral.integral_pos (by linarith)
      (continuous_cost _ _).continuousOn (fun y _ => hn y)
      ⟨x,hx,lt_of_le_of_ne (hn x) (Ne.symm he)⟩)
  · intro h
    have he (L : ℝ) : score P V f t L = 0 := by
      rw [score_eq P V f t L (hi L)]
      apply Finset.sum_eq_zero
      intro i _
      simp only [(follows_iff P _).mp (h i)]
      simp
    simp only [show score P V f t = fun _ => 0 from funext he]
    exact tendsto_const_nhds

/-- An explicit smooth, non-Gaussian target and its calibrated potential. -/
def rational : Profile where
  R x := 1/(1+x^2)
  A := {
    val := fun x => -2*x/(1+x^2)
    grad := fun x => (2*x^2-2)/(1+x^2)^2
    h := by
      intro x
      have hd : HasDerivAt (fun y : ℝ => 1+y^2) (2*x) x := by
        simpa using! ((hasDerivAt_id' x).pow 2).const_add 1
      convert ((hasDerivAt_id' x).const_mul (-2)).div hd (by positivity) using 1

      ring }
  pos _ := by positivity
  link := by
    intro x
    have hd : HasDerivAt (fun y : ℝ => 1+y^2) (2*x) x := by
      simpa using! ((hasDerivAt_id' x).pow 2).const_add 1
    convert (hasDerivAt_const x (1:ℝ)).div hd (by positivity) using 1

    field_simp
    ring

def trap : Field where
  val x := 4/(1+x^2) - Real.log (1+x^2)
  grad x := -2*x*(5+x^2)/(1+x^2)^2
  h := by
    intro x
    have hd : HasDerivAt (fun y : ℝ => 1+y^2) (2*x) x := by
      simpa using! ((hasDerivAt_id' x).pow 2).const_add 1
    convert ((hasDerivAt_const x (4:ℝ)).div hd (by positivity)).sub (hd.log (by positivity)) using 1

    field_simp
    ring

theorem calibration (x : ℝ) : weight trap rational.A x = -2 := by
  simp only [weight,trap,rational]
  field_simp
  ring

def curvature (f : ι → Solution trap) (t L : ℝ) :=
  ∑ i, ∫ x in -L..L, x^2 * accel (f i).ψ t x
def traceMass (f : ι → Solution trap) (t L : ℝ) :=
  ∑ i, ∫ x in -L..L, mass ((f i).ψ t) x
def correction (f : ι → Solution trap) (t L : ℝ) :=
  ∑ i, (edge ((f i).ψ t) trap rational.A L - edge ((f i).ψ t) trap rational.A (-L))

theorem calibrated_score (f : ι → Solution trap) (t L : ℝ)
    (hi : ∀ i, Continuous (accel (f i).ψ t)) :
    score rational trap f t L =
      (1/2)*curvature f t L - 2*traceMass f t L + correction f t L := by
  unfold score curvature traceMass correction
  rw [Finset.mul_sum, Finset.mul_sum, ← Finset.sum_sub_distrib, ← Finset.sum_add_distrib]
  apply Finset.sum_congr rfl
  intro i _
  unfold readout
  congr 1
  have hc : Continuous (mass ((f i).ψ t)) :=
    continuous_iff_continuousAt.mpr fun x => (grad_mass _ x).continuousAt
  have hh : Continuous (fun x : ℝ => x^2 * accel (f i).ψ t x) :=
    (continuous_id.pow 2).mul (hi i)
  have hh' : Continuous (fun x => (1/2:ℝ)*(x^2 * accel (f i).ψ t x)) := continuous_const.mul hh
  have hc' : Continuous (fun x => (2:ℝ)*mass ((f i).ψ t) x) := continuous_const.mul hc
  rw [← intervalIntegral.integral_const_mul, ← intervalIntegral.integral_const_mul,
    ← intervalIntegral.integral_sub
      (hh'.intervalIntegrable _ _)
      (hc'.intervalIntegrable _ _)]
  apply intervalIntegral.integral_congr
  intro x _
  simp only [signal, calibration]
  ring

theorem readout_iff (f : ι → Solution trap) (t : ℝ)
    (hi : ∀ i, Continuous (accel (f i).ψ t))
    (hm : Tendsto (traceMass f t) atTop (𝓝 1))
    (he : Tendsto (correction f t) atTop (𝓝 0)) :
    Tendsto (curvature f t) atTop (𝓝 4) ↔ ∀ i, Follows rational ((f i).ψ t) := by
  have hs (L : ℝ) (i : ι) : IntervalIntegrable
      (signal ((f i).ψ t) trap rational.A (accel (f i).ψ t)) volume (-L) L := by
    have hc : Continuous (mass ((f i).ψ t)) :=
      continuous_iff_continuousAt.mpr fun x => (grad_mass _ x).continuousAt
    apply Continuous.intervalIntegrable
    unfold signal
    simp only [calibration]
    have := hi i
    fun_prop
  rw [← certify rational trap f t hs]
  constructor
  · intro h
    have hl := ((h.const_mul (1/2)).sub (hm.const_mul 2)).add he
    rw [show (1:ℝ)/2 * 4 - 2 * 1 + 0 = 0 by norm_num] at hl
    exact hl.congr' (Eventually.of_forall fun L => (calibrated_score f t L hi).symm)
  · intro h
    have hl := ((h.add (hm.const_mul 2)).sub he).const_mul 2
    rw [show (2:ℝ)*(0+2*1-0) = 4 by norm_num] at hl
    apply hl.congr'
    exact Eventually.of_forall fun L => by
      dsimp only
      rw [calibrated_score f t L hi]
      ring

theorem lower_bound (f : ι → Solution trap) (t C : ℝ)
    (hi : ∀ i, Continuous (accel (f i).ψ t))
    (hm : Tendsto (traceMass f t) atTop (𝓝 1))
    (he : Tendsto (correction f t) atTop (𝓝 0))
    (hc : Tendsto (curvature f t) atTop (𝓝 C)) : 4 ≤ C := by
  have hl := ((hc.const_mul (1/2)).sub (hm.const_mul 2)).add he
  have hn : 0 ≤ (1/2:ℝ)*C - 2*1 + 0 := by
    apply le_of_tendsto_of_tendsto tendsto_const_nhds hl
    filter_upwards [eventually_ge_atTop (0:ℝ)] with L hL
    rw [← calibrated_score f t L hi]
    unfold score
    apply Finset.sum_nonneg
    intro i _
    have hs : Continuous (signal ((f i).ψ t) trap rational.A (accel (f i).ψ t)) := by
      have h : Continuous (mass ((f i).ψ t)) :=
        continuous_iff_continuousAt.mpr fun x => (grad_mass _ x).continuousAt
      unfold signal
      simp only [calibration]
      have := hi i
      fun_prop
    rw [physical_window trap rational.A (f i) t _ _ (hs.intervalIntegrable _ _)]
    exact intervalIntegral.integral_nonneg (by linarith) (fun x _ => by unfold cost; positivity)
  linarith

end
end LeanMath.Readout
