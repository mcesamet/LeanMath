import LeanMath.References

/-! Two distinguishable one-dimensional oscillators. Units ℏ = m = ω = 1.
Use real and imaginary components, omitting a constant normalization factor.
The coordinate Hamiltonian is H = (-∂²x - ∂²y + x² + y²)/2. -/
namespace LeanMath.Vortex
open Real
noncomputable section

def g (x : ℝ) := exp (-(x^2)/2)
def excited (x : ℝ) := x * g x

theorem dg (x : ℝ) : HasDerivAt g (-x*g x) x := by
  have h := (((hasDerivAt_id' x).pow 2).neg.div_const 2).exp
  convert h using 1
  · rfl
  simp only [g, Pi.neg_apply, Pi.pow_apply]
  ring

theorem de (x : ℝ) : HasDerivAt excited ((1-x^2)*g x) x := by
  convert (hasDerivAt_id' x).mul (dg x) using 1
  · rfl
  ring

def Eigen (f : ℝ → ℝ) (e : ℝ) : Prop :=
  ∀ x, DifferentiableAt ℝ f x ∧ HasDerivAt (deriv f) ((x^2-e)*f x) x

theorem ground : Eigen g 1 := by
  have he : deriv g = fun t => -t * g t := funext fun t => (dg t).deriv
  intro x
  refine ⟨(dg x).differentiableAt, ?_⟩
  rw [he]
  convert (hasDerivAt_id' x).neg.mul (dg x) using 1
  simp only [Pi.neg_apply]
  ring

theorem first : Eigen excited 3 := by
  have he : deriv excited = fun t => (1-t^2)*g t := funext fun t => (de t).deriv
  intro x
  refine ⟨(de x).differentiableAt, ?_⟩
  rw [he]
  convert ((hasDerivAt_const x (1:ℝ)).sub ((hasDerivAt_id' x).pow 2)).mul (dg x) using 1
  simp only [Pi.sub_apply, Pi.pow_apply, excited]
  ring

def re (x y : ℝ) := excited x * g y
def im (x y : ℝ) := g x * excited y

/-- A rank-one product would have every two-by-two minor zero. -/
theorem entangled :
    ¬ ∃ a b : ℝ → ℂ, ∀ x y, (re x y : ℂ) + Complex.I * im x y = a x * b y := by
  rintro ⟨a,b,h⟩
  have h₀ := h 0 0
  have h₁ := h 1 0
  have h₂ := h 0 1
  have hp : g 1 ≠ 0 := (exp_pos _).ne'
  simp [re, im, excited] at h₀ h₁ h₂
  have gz : g 0 = 1 := by simp [g]
  rcases h₀ with ha|hb
  · simp [ha, gz, hp] at h₂
  · simp [hb, gz, hp] at h₁

def waveR (t x y : ℝ) := re x y * cos (2*t) + im x y * sin (2*t)
def waveI (t x y : ℝ) := im x y * cos (2*t) - re x y * sin (2*t)

def d2 (f : ℝ → ℝ) (x : ℝ) := deriv (deriv f) x

theorem second {f h : ℝ → ℝ} {a b : ℝ} (hf : Eigen f a) (hh : Eigen h b)
    (p q x : ℝ) : d2 (fun t => f t * p + h t * q) x =
      (x^2-a) * f x * p + (x^2-b) * h x * q := by
  have he : deriv (fun t => f t * p + h t * q) =
      fun t => deriv f t * p + deriv h t * q := funext fun t =>
    (((hf t).1.hasDerivAt.mul_const p).add ((hh t).1.hasDerivAt.mul_const q)).deriv
  unfold d2
  rw [he]
  exact (((hf x).2.mul_const p).add ((hh x).2.mul_const q)).deriv

def H (f : ℝ → ℝ → ℝ) (x y : ℝ) :=
  ((x^2+y^2)*f x y - d2 (fun u => f u y) x - d2 (f x) y)/2

theorem energy (a b x y : ℝ) :
    H (fun s t => re s t*a + im s t*b) x y = 2*(re x y*a + im x y*b) := by
  have hx : (fun u => re u y*a + im u y*b) =
      fun u => excited u*(g y*a) + g u*(excited y*b) := by
    funext u
    unfold re im
    ring
  have hy : (fun u => re x u*a + im x u*b) =
      fun u => g u*(excited x*a) + excited u*(g x*b) := by
    funext u
    unfold re im
    ring
  unfold H
  dsimp only
  rw [hx, hy, second first ground, second ground first]
  unfold re im
  ring

theorem schrodinger (t x y : ℝ) :
    HasDerivAt (fun s => waveR s x y) (H (waveI t) x y) t ∧
    HasDerivAt (fun s => waveI s x y) (-H (waveR t) x y) t := by
  have he : waveI t = fun a b => re a b * (-sin (2*t)) + im a b * cos (2*t) := by
    funext a b
    unfold waveI
    ring
  have ht := (hasDerivAt_id' t).const_mul 2
  constructor
  · rw [he, energy]
    convert (ht.cos.const_mul (re x y)).add (ht.sin.const_mul (im x y)) using 1
    · rfl
    ring
  · unfold waveR
    rw [energy]
    convert (ht.cos.const_mul (im x y)).sub (ht.sin.const_mul (re x y)) using 1
    · rfl
    ring

def radius (x y : ℝ) := x^2+y^2
def envelope (x y : ℝ) := (g x * g y)^2
def rho (x y : ℝ) := radius x y * envelope x y

theorem density (t x y : ℝ) : waveR t x y ^ 2 + waveI t x y ^ 2 = rho x y := by
  unfold waveR waveI re im excited rho radius envelope
  linear_combination (x^2+y^2)*(g x*g y)^2 * sin_sq_add_cos_sq (2*t)

theorem nonnode {x y : ℝ} (h : 0 < radius x y) : 0 < rho x y := by
  unfold rho envelope g
  positivity

/-- Imaginary part of the conjugate wave times its spatial derivative. -/
def current (a b : ℝ → ℝ) (x : ℝ) := a x * deriv b x - b x * deriv a x

theorem phase (t x : ℝ) {a b : ℝ → ℝ} (ha : DifferentiableAt ℝ a x)
    (hb : DifferentiableAt ℝ b x) :
    current (fun u => a u*cos t + b u*sin t) (fun u => b u*cos t - a u*sin t) x =
      current a b x := by
  have h₁ := ((ha.hasDerivAt.mul_const (cos t)).add (hb.hasDerivAt.mul_const (sin t))).deriv
  have h₂ := ((hb.hasDerivAt.mul_const (cos t)).sub (ha.hasDerivAt.mul_const (sin t))).deriv
  change deriv (fun u => a u*cos t + b u*sin t) x = _ at h₁
  change deriv (fun u => b u*cos t - a u*sin t) x = _ at h₂
  unfold current
  dsimp only
  rw [h₁,h₂]
  linear_combination (a x * deriv b x - b x * deriv a x) * sin_sq_add_cos_sq t

def jx (t x y : ℝ) := current (fun u => waveR t u y) (fun u => waveI t u y) x
def jy (t x y : ℝ) := current (waveR t x) (waveI t x) y

theorem flux (t x y : ℝ) : jx t x y = -y * envelope x y ∧ jy t x y = x * envelope x y := by
  have hx := (de x).mul_const (g y)
  have hy := (dg x).mul_const (excited y)
  have hu := (dg y).const_mul (excited x)
  have hv := (de y).const_mul (g x)
  constructor
  · unfold jx waveR waveI re im
    rw [phase _ _ hx.differentiableAt hy.differentiableAt]
    unfold current
    rw [hx.deriv,hy.deriv]
    unfold excited envelope
    ring
  · unfold jy waveR waveI re im
    rw [phase _ _ hu.differentiableAt hv.differentiableAt]
    unfold current
    rw [hu.deriv,hv.deriv]
    unfold excited envelope
    ring

theorem guidance (t x y : ℝ) (h : 0 < radius x y) :
    jx t x y / rho x y = -y / radius x y ∧ jy t x y / rho x y = x / radius x y := by
  have he : envelope x y ≠ 0 := by unfold envelope g; positivity
  rw [(flux t x y).1,(flux t x y).2,rho]
  constructor <;> field_simp

theorem nonlocality (t : ℝ) :
    ¬ ∃ v : ℝ → ℝ, ∀ x y, 0 < radius x y → jx t x y / rho x y = v x := by
  rintro ⟨v,h⟩
  have test (y : ℝ) (hy : 0 < radius 0 y) :=
    ((guidance t 0 y hy).1.symm.trans (h 0 y hy))
  have bad := (test 1 (by norm_num [radius])).trans (test (-1) (by norm_num [radius])).symm
  norm_num [radius] at bad

end
end LeanMath.Vortex
