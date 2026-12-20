import LeanMath.References

/-! Units m = ℏ = 1. A slice records the real and imaginary spatial jets of
one (possibly unnormalised) channel at the observation time. -/
namespace LeanMath.Virial
noncomputable section
open Set MeasureTheory

structure Jet where
  u : ℝ → ℝ
  d : ℝ → ℝ
  dd : ℝ → ℝ
  ddd : ℝ → ℝ
  h : ∀ x, HasDerivAt u (d x) x
  h₁ : ∀ x, HasDerivAt d (dd x) x
  h₂ : ∀ x, HasDerivAt dd (ddd x) x

structure Field where
  val : ℝ → ℝ
  grad : ℝ → ℝ
  h : ∀ x, HasDerivAt val (grad x) x

structure Slice where
  a : Jet
  b : Jet

variable (s : Slice) (V A : Field)

def mass (x : ℝ) := (s.a.u x)^2 + (s.b.u x)^2
def flow (x : ℝ) := s.a.u x*s.b.d x - s.b.u x*s.a.d x
def halfGrad (x : ℝ) := s.a.u x*s.a.d x + s.b.u x*s.b.d x
def kinetic (x : ℝ) := (s.a.d x)^2 + (s.b.d x)^2
def bend (x : ℝ) := s.a.u x*s.a.dd x + s.b.u x*s.b.dd x
def stress (x : ℝ) := (kinetic s x - bend s x)/2

/-- The two real Schrödinger equations and their spatial derivatives. -/
def H (u : Jet) (x : ℝ) := -u.dd x/2 + V.val x*u.u x
def Hx (u : Jet) (x : ℝ) := -u.ddd x/2 + V.grad x*u.u x + V.val x*u.d x

theorem hamiltonian (u : Jet) (x : ℝ) : HasDerivAt (H V u) (Hx V u x) x := by
  convert (((u.h₂ x).neg.div_const 2).add ((V.h x).mul (u.h x))) using 1
  · rfl
  unfold Hx
  ring

def jt (x : ℝ) := H V s.b x*s.b.d x - s.a.u x*Hx V s.a x +
  H V s.a x*s.a.d x - s.b.u x*Hx V s.b x

theorem continuity (ψ : ℝ → Slice) (t x : ℝ)
    (ha : HasDerivAt (fun r => (ψ r).a.u x) (H V (ψ t).b x) t)
    (hb : HasDerivAt (fun r => (ψ r).b.u x) (-H V (ψ t).a x) t) :
    HasDerivAt (fun r => mass (ψ r) x) (-deriv (flow (ψ t)) x) t := by
  have hx : HasDerivAt (flow (ψ t)) _ x :=
    (((ψ t).a.h x).mul ((ψ t).b.h₁ x)).sub (((ψ t).b.h x).mul ((ψ t).a.h₁ x))
  rw [hx.deriv]
  convert (ha.pow 2).add (hb.pow 2) using 1
  · rfl
  unfold H
  ring

theorem current_rate (ψ : ℝ → Slice) (t x : ℝ)
    (ha : HasDerivAt (fun r => (ψ r).a.u x) (H V (ψ t).b x) t)
    (hb : HasDerivAt (fun r => (ψ r).b.u x) (-H V (ψ t).a x) t)
    (hax : HasDerivAt (fun r => (ψ r).a.d x) (Hx V (ψ t).b x) t)
    (hbx : HasDerivAt (fun r => (ψ r).b.d x) (-Hx V (ψ t).a x) t) :
    HasDerivAt (fun r => flow (ψ r) x) (jt (ψ t) V x) t := by
  convert (ha.mul hbx).sub (hb.mul hax) using 1
  · rfl
  unfold jt
  ring

theorem momentum (x : ℝ) :
    HasDerivAt (stress s) (-jt s V x - V.grad x * mass s x) x := by
  have hk := ((s.a.h₁ x).pow 2).add ((s.b.h₁ x).pow 2)
  have hb := ((s.a.h x).mul (s.a.h₂ x)).add ((s.b.h x).mul (s.b.h₂ x))
  convert (hk.sub hb).div_const 2 using 1
  · rfl
  simp only [jt,H,Hx,mass]
  ring

theorem grad_mass (x : ℝ) : HasDerivAt (mass s) (2*halfGrad s x) x := by
  convert ((s.a.h x).pow 2).add ((s.b.h x).pow 2) using 1
  · rfl
  unfold halfGrad
  ring

theorem grad_half (x : ℝ) : HasDerivAt (halfGrad s) (kinetic s x + bend s x) x := by
  convert ((s.a.h x).mul (s.a.h₁ x)).add ((s.b.h x).mul (s.b.h₁ x)) using 1
  · rfl
  unfold kinetic bend
  ring

/-- Positive kinetic cap for the guidance velocity in any real direction.
The statement also covers zeros using total real division. -/
theorem cap (x : ℝ) : mass s x * (flow s x / mass s x)^2 ≤ kinetic s x := by
  have h : 0 ≤ mass s x := by unfold mass; positivity
  rcases h.eq_or_lt with e|e
  · rw [← e,zero_mul]
    unfold kinetic
    positivity
  · have hi : (flow s x)^2 + (halfGrad s x)^2 = mass s x * kinetic s x := by
      unfold flow halfGrad mass kinetic
      ring
    field_simp
    nlinarith [sq_nonneg (halfGrad s x)]

def cost (x : ℝ) := (s.a.d x - A.val x*s.a.u x)^2 + (s.b.d x - A.val x*s.b.u x)^2
def edge (x : ℝ) := x^2/2*jt s V x + x*stress s x + halfGrad s x/2 - A.val x*mass s x
def weight (x : ℝ) := x*V.grad x + A.grad x + (A.val x)^2
def signal (acc : ℝ → ℝ) (x : ℝ) := x^2/2*acc x + weight V A x*mass s x

theorem local_balance (acc : ℝ → ℝ) (x : ℝ)
    (hc : HasDerivAt (jt s V) (-acc x) x) :
    HasDerivAt (edge s V A) (cost s A x - signal s V A acc x) x := by
  have hi := hasDerivAt_id' x
  have hp := (((hi.pow 2).div_const 2).mul hc).add (hi.mul (momentum s V x))
  convert (hp.add ((grad_half s x).div_const 2)).sub ((A.h x).mul (grad_mass s x)) using 1
  · rfl
  simp only [cost, signal, weight, stress, kinetic, halfGrad, mass, Pi.pow_apply]
  ring

/-- Sufficient regularity of a time-dependent solution. The last two fields
are commutation of mixed derivatives, with the first time derivatives
already substituted from the evolution law. -/
structure Solution (V : Field) where
  ψ : ℝ → Slice
  realTime : ∀ t x, HasDerivAt (fun r => (ψ r).a.u x) (H V (ψ t).b x) t
  imagTime : ∀ t x, HasDerivAt (fun r => (ψ r).b.u x) (-H V (ψ t).a x) t
  realMix : ∀ t x, deriv (fun r => (ψ r).a.d x) t = deriv (H V (ψ t).b) x
  imagMix : ∀ t x, deriv (fun r => (ψ r).b.d x) t = -deriv (H V (ψ t).a) x
  realReg : ∀ t x, DifferentiableAt ℝ (fun r => (ψ r).a.d x) t
  imagReg : ∀ t x, DifferentiableAt ℝ (fun r => (ψ r).b.d x) t
  jReg : ∀ t, Differentiable ℝ (fun x => deriv (fun r => flow (ψ r) x) t)
  commute : ∀ t x, HasDerivAt (fun r => deriv (flow (ψ r)) x)
    (deriv (fun y => deriv (fun r => flow (ψ r) y) t) x) t

def accel (ψ : ℝ → Slice) (t x : ℝ) := deriv (deriv (fun r => mass (ψ r) x)) t

theorem acceleration (P : Solution V) (t x : ℝ) :
    HasDerivAt (jt (P.ψ t) V) (-accel P.ψ t x) x := by
  have eq : jt (P.ψ t) V = fun y => deriv (fun r => flow (P.ψ r) y) t := by
    funext y
    apply Eq.symm
    apply HasDerivAt.deriv
    apply current_rate V P.ψ t y (P.realTime t y) (P.imagTime t y)
    · rw [← (hamiltonian V (P.ψ t).b y).deriv, ← P.realMix]
      exact (P.realReg t y).hasDerivAt
    · rw [← (hamiltonian V (P.ψ t).a y).deriv, ← P.imagMix]
      exact (P.imagReg t y).hasDerivAt
  have eq' : deriv (fun r => mass (P.ψ r) x) = fun r => -deriv (flow (P.ψ r)) x :=
    funext fun r => (continuity V P.ψ r x (P.realTime r x) (P.imagTime r x)).deriv
  unfold accel
  rw [eq',eq]
  have he : deriv (fun r => -deriv (flow (P.ψ r)) x) t =
      -deriv (fun y => deriv (fun r => flow (P.ψ r) y) t) x := (P.commute t x).neg.deriv
  rw [he,neg_neg]
  exact (P.jReg t x).hasDerivAt

theorem continuous_cost : Continuous (cost s A) := by
  have h (j : Jet) : Continuous (fun x => (j.d x - A.val x * j.u x)^2) :=
    ((continuous_iff_continuousAt.mpr (fun x => (j.h₁ x).continuousAt)).sub
      ((continuous_iff_continuousAt.mpr (fun x => (A.h x).continuousAt)).mul
        (continuous_iff_continuousAt.mpr (fun x => (j.h x).continuousAt)))).pow 2
  exact (h s.a).add (h s.b)

def readout (acc : ℝ → ℝ) (a b : ℝ) :=
  (∫ x in a..b, signal s V A acc x) + (edge s V A b - edge s V A a)

theorem window (acc : ℝ → ℝ) (hc : ∀ x, HasDerivAt (jt s V) (-acc x) x)
    (a b : ℝ) (hi : IntervalIntegrable (signal s V A acc) volume a b) :
    readout s V A acc a b = ∫ x in a..b, cost s A x := by
  have hk := (continuous_cost s A).intervalIntegrable (μ := volume) a b
  have h := intervalIntegral.integral_eq_sub_of_hasDerivAt
    (f := edge s V A) (f' := fun x => cost s A x - signal s V A acc x)
    (fun x _ => local_balance s V A acc x (hc x)) (hk.sub hi)
  rw [intervalIntegral.integral_sub hk hi] at h
  unfold readout
  linarith

theorem physical_window (P : Solution V) (t a b : ℝ)
    (hi : IntervalIntegrable (signal (P.ψ t) V A (accel P.ψ t)) volume a b) :
    readout (P.ψ t) V A (accel P.ψ t) a b = ∫ x in a..b, cost (P.ψ t) A x :=
  window _ _ _ _ (acceleration V P t) a b hi

theorem zero_cost (a b : ℝ) (hab : a < b) (hz : (∫ x in a..b, cost s A x) = 0)
    (x : ℝ) (hx : x ∈ Icc a b) : s.a.d x = A.val x * s.a.u x ∧ s.b.d x = A.val x * s.b.u x := by
  have h : cost s A x ≤ 0 := by
    by_contra! he
    have hp := intervalIntegral.integral_pos hab (continuous_cost s A).continuousOn
      (fun y _ => by unfold cost; positivity) ⟨x,hx,he⟩
    exact hp.ne' hz
  unfold cost at h
  constructor
  · nlinarith [sq_nonneg (s.b.d x - A.val x * s.b.u x)]
  · nlinarith [sq_nonneg (s.a.d x - A.val x * s.a.u x)]

end
end LeanMath.Virial
