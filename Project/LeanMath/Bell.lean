import LeanMath.References

/-! Two real qubit measurements on |Φ+⟩, with an explicit local-model test.
The state preparation and Born rule are physical inputs. -/
namespace LeanMath.Bell

open MeasureTheory

def sign (a : Bool) : ℝ := if a then -1 else 1

structure Axis where
  z : ℝ
  x : ℝ
  unit : z^2 + x^2 = 1

noncomputable def alice (i : Bool) : Axis :=
  if i then ⟨0,1,by norm_num⟩ else ⟨1,0,by norm_num⟩

noncomputable def bob (j : Bool) : Axis :=
  if j then ⟨3/5,-4/5,by norm_num⟩ else ⟨3/5,4/5,by norm_num⟩

/-- Symmetric real 2×2 matrices encoded by the two diagonal and one off-diagonal entry. -/
structure Sym where
  a : ℝ
  b : ℝ
  d : ℝ

noncomputable def projector (u : Axis) (s : Bool) : Sym :=
  ⟨(1 + sign s * u.z)/2, sign s * u.x/2, (1 - sign s * u.z)/2⟩

theorem idempotent (u : Axis) (s : Bool) :
    let p := projector u s
    p.a^2 + p.b^2 = p.a ∧ p.b * (p.a + p.d) = p.b ∧ p.d^2 + p.b^2 = p.d := by
  cases s <;> norm_num [projector, sign] <;> constructor
  all_goals first | constructor <;> nlinarith [u.unit] | nlinarith [u.unit]

theorem complete (u : Axis) :
    let p := projector u false
    let q := projector u true
    p.a + q.a = 1 ∧ p.b + q.b = 0 ∧ p.d + q.d = 1 := by
  norm_num [projector, sign]
  exact ⟨by ring, by constructor <;> ring⟩

/-- Expanded Born expectation ⟨Φ+| P ⊗ Q |Φ+⟩, where Φ+ = (|00⟩ + |11⟩)/√2. -/
noncomputable def born (i j a b : Bool) : ℝ :=
  let p := projector (alice i) a
  let q := projector (bob j) b
  (p.a*q.a + 2*p.b*q.b + p.d*q.d)/2

noncomputable def corr (p : Bool → Bool → Bool → Bool → ℝ) (i j : Bool) :=
  p i j false false + p i j true true - p i j false true - p i j true false

noncomputable def score (c : Bool → Bool → ℝ) : ℝ :=
  c false false + c false true + c true false - c true true

theorem born_formula (i j a b : Bool) :
    born i j a b = (1 + sign a * sign b *
      ((alice i).z * (bob j).z + (alice i).x * (bob j).x))/4 := by
  unfold born projector
  dsimp only
  ring

/-- Run the projectors on the two nonzero input amplitudes of |Φ+⟩.
The factor 1/2 is the squared common amplitude. -/
noncomputable def projectedNorm (p q : Sym) : ℝ :=
  ((p.a*q.a + p.b*q.b)^2 + (p.a*q.b + p.b*q.d)^2 +
    (p.b*q.a + p.d*q.b)^2 + (p.b*q.b + p.d*q.d)^2) / 2

theorem projection_check (i j a b : Bool) :
    projectedNorm (projector (alice i) a) (projector (bob j) b) = born i j a b := by
  cases i <;> cases j <;> cases a <;> cases b <;>
    norm_num [projectedNorm, projector, alice, bob, born_formula, sign]

theorem normalized (i j : Bool) :
    (∀ a b, 0 < born i j a b) ∧
    (∀ a, born i j a false + born i j a true = 1/2) ∧
    (∀ b, born i j false b + born i j true b = 1/2) ∧
    born i j false false + born i j false true + born i j true false + born i j true true = 1 := by
  cases i <;> cases j <;> norm_num [Bool.forall_bool, born_formula, sign, alice, bob]

theorem quantum_score : score (corr born) = 14/5 := by
  norm_num [score, corr, born_formula, sign, alice, bob]

variable {Λ : Type} [MeasurableSpace Λ]

/-- The same probability measure is used for all four setting pairs.
A and B receive only their own setting and the shared hidden state. -/
noncomputable def product (A B : Bool → Λ → Bool) (i j : Bool) (z : Λ) :=
  sign (A i z) * sign (B j z)

omit [MeasurableSpace Λ] in
theorem local_bound (A B : Bool → Λ → Bool) (z : Λ) :
    score (fun i j => product A B i j z) ≤ 2 := by
  simp only [score, product]
  cases A false z <;> cases A true z <;> cases B false z <;> cases B true z <;>
    norm_num [sign]

theorem chsh (μ : Measure Λ) [IsProbabilityMeasure μ] (A B : Bool → Λ → Bool)
    (hi : ∀ i j, Integrable (product A B i j) μ) :
    score (fun i j => ∫ z, product A B i j z ∂μ) ≤ 2 := by
  have h₀ : Integrable (fun z => product A B false false z + product A B false true z) μ := (hi false false).add (hi false true)
  have h₁ : Integrable (fun z => product A B false false z + product A B false true z +
      product A B true false z) μ := h₀.add (hi true false)
  have h := integral_mono (h₁.sub (hi true true)) (integrable_const (2:ℝ)) (local_bound A B)
  simp only [Pi.sub_apply] at h
  rw [integral_sub h₁ (hi true true), integral_add h₀ (hi true false),
    integral_add (hi false false) (hi false true)] at h
  simpa [score] using h

/-- White noise has zero correlation. The visibility multiplies all four correlations. -/
theorem noise_limit (μ : Measure Λ) [IsProbabilityMeasure μ] (A B : Bool → Λ → Bool)
    (hi : ∀ i j, Integrable (product A B i j) μ) (v : ℝ)
    (match_all : ∀ i j, (∫ z, product A B i j z ∂μ) = v * corr born i j) : v ≤ 5/7 := by
  have h := chsh μ A B hi
  simp only [match_all] at h
  have he : score (fun i j => v * corr born i j) = v * score (corr born) := by
    unfold score
    ring
  rw [he, quantum_score] at h
  linarith

theorem no_local_model (μ : Measure Λ) [IsProbabilityMeasure μ] (A B : Bool → Λ → Bool)
    (hi : ∀ i j, Integrable (product A B i j) μ) :
    ¬ ∀ i j, (∫ z, product A B i j z ∂μ) = corr born i j := by
  intro all
  have h := noise_limit μ A B hi 1 (fun i j => by rw [all, one_mul])
  norm_num at h

/-- A deterministic simulator with access to both settings. The first ten seeds
give Alice outcome false. The remaining ten give true. Bob uses i as well as j. -/
def simulate (i j : Bool) (r : Fin 20) : Bool × Bool :=
  let a := decide (10 ≤ r.val)
  let k := if i then (if j then 1 else 9) else 8
  (a, if r.val % 10 < k then a else !a)

def hits (i j a b : Bool) : ℕ :=
  ((List.finRange 20).filter (fun r => simulate i j r == (a,b))).length

theorem exact_table (i j a b : Bool) : (hits i j a b : ℝ)/20 = born i j a b := by
  have table : ∀ x y s t, hits x y s t =
      (if s = t then (if x then (if y then 1 else 9) else 8)
        else (if x then (if y then 9 else 1) else 2)) := by decide
  rw [table]
  cases i <;> cases j <;> cases a <;> cases b <;>
    norm_num [born_formula, sign, alice, bob]

theorem remote_setting : (simulate false false ⟨8,by decide⟩).2 ≠
    (simulate true false ⟨8,by decide⟩).2 := by decide

/-- At visibility 5/7 a local table suffices. The two responses depend only
on the local setting and one shared uniform index. -/
def localA (i : Bool) (r : Fin 28) : Bool :=
  let k := r.val % 14
  xor (decide (r.val ≥ 14)) (i && decide (k < 4 ∨ (8 ≤ k ∧ k < 11)))

def localB (j : Bool) (r : Fin 28) : Bool :=
  let k := r.val % 14
  xor (decide (r.val ≥ 14)) (if j then decide (4 ≤ k ∧ k < 8) else decide (k < 4))

def localHits (i j a b : Bool) : ℕ :=
  ((List.finRange 28).filter (fun r => (localA i r, localB j r) == (a,b))).length

theorem boundary (i j a b : Bool) :
    (localHits i j a b : ℝ)/28 = (5/7)*born i j a b + (2/7)*(1/4) := by
  have table : ∀ x y s t, localHits x y s t =
      (if s = t then (if x then (if y then 3 else 11) else 10)
        else (if x then (if y then 11 else 3) else 4)) := by decide
  rw [table]
  cases i <;> cases j <;> cases a <;> cases b <;>
    norm_num [born_formula, sign, alice, bob]

end LeanMath.Bell
