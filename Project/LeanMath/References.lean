import LeanMath.Blueprints
import Mathlib.Analysis.SpecialFunctions.Integrals.Basic

/-!
Laplace's rule of succession and conditional determinism.
The sampling model and the transition law are explicit assumptions.
No statement about the physical universe is an axiom of this file.
-/
namespace LeanMath.References

open Filter Topology

/-- Uniform prior, likelihood for a particular ordered sequence of Bernoulli outcomes. -/
noncomputable def evidence (s f : ℕ) : ℝ :=
  ∫ t in (0 : ℝ)..1, t^s * (1-t)^f

theorem evidence_zero (s : ℕ) : evidence s 0 = 1 / ((s : ℝ) + 1) := by
  simp [evidence, integral_pow]

theorem split_evidence (s f : ℕ) :
    evidence s (f+1) = evidence s f - evidence (s+1) f := by
  have h (k : ℕ) : Continuous (fun t : ℝ => t^k * (1-t)^f) :=
    (continuous_id.pow k).mul ((continuous_const.sub continuous_id).pow f)
  unfold evidence
  rw [← intervalIntegral.integral_sub ((h s).intervalIntegrable _ _)
    ((h (s+1)).intervalIntegrable _ _)]
  apply intervalIntegral.integral_congr
  intro x _
  simp only [pow_succ]
  ring

/-- Simultaneous induction keeps every division justified, including the empty sample. -/
theorem evidence_step (s f : ℕ) : 0 < evidence s f ∧
    evidence (s+1) f = evidence s f * ((s : ℝ)+1) / ((s : ℝ)+f+2) := by
  induction f generalizing s with
  | zero =>
    rw [evidence_zero, evidence_zero]
    constructor
    · positivity
    · push_cast
      field_simp
      ring
  | succ f ih =>
    rcases ih s with ⟨hp,hs⟩
    rw [split_evidence s f, split_evidence (s+1) f, (ih (s+1)).2, hs]
    constructor
    · have hd : 0 < (s : ℝ)+f+2 := by positivity
      apply sub_pos.mpr
      rw [div_lt_iff₀ hd]
      exact mul_lt_mul_of_pos_left (by linarith [(Nat.cast_nonneg (α := ℝ) f)]) hp
    · push_cast
      field_simp
      ring

noncomputable def predict (s f : ℕ) := evidence (s+1) f / evidence s f

theorem succession (s f : ℕ) :
    predict s f = ((s : ℝ)+1) / ((s : ℝ)+f+2) := by
  have hp := (evidence_step s f).1
  unfold predict
  rw [(evidence_step s f).2]
  field_simp

/-- Two equally weighted branches with scaled pseudo-counts implement the same ratio. -/
theorem graph_bridge (s f : ℕ) :
    LeanMath.Engine.bayesFast (1/2) (((s : ℝ)+1)/10000) (((f : ℝ)+1)/10000) =
    predict s f := by
  rw [succession]
  unfold LeanMath.Engine.bayesFast
  rw [show ((f:ℝ)+1)/10000 + 1/2 * (((s:ℝ)+1)/10000 - ((f:ℝ)+1)/10000)
    = ((s:ℝ)+f+2)/20000 by ring]
  field_simp
  ring

theorem uncertainty (s f : ℕ) :
    1 - predict s f = ((f : ℝ)+1) / ((s : ℝ)+f+2) := by
  rw [succession]
  field_simp
  ring

theorem finite_uncertainty (s f : ℕ) : 0 < predict s f ∧ predict s f < 1 := by
  constructor
  · rw [succession]
    positivity
  · apply sub_pos.mp
    rw [uncertainty]
    positivity

theorem next_gain (s f : ℕ) :
    predict (s+1) f - predict s f =
      ((f:ℝ)+1) / (((s:ℝ)+f+2)*((s:ℝ)+f+3)) := by
  rw [succession, succession]
  push_cast
  field_simp
  ring

theorem limit_one (f : ℕ) : Tendsto (fun s : ℕ => predict s f) atTop (𝓝 1) := by
  have h : Tendsto (fun s : ℕ => (s:ℝ)+f+2) atTop atTop :=
    tendsto_atTop_mono (fun s => show (s:ℝ) ≤ (s:ℝ)+f+2 by
      linarith [Nat.cast_nonneg (α := ℝ) f]) tendsto_natCast_atTop_atTop
  have g : Tendsto (fun s : ℕ => 1 - predict s f) atTop (𝓝 0) := by
    simp only [uncertainty]
    exact tendsto_const_nhds.div_atTop h
  simpa using (tendsto_const_nhds (x := (1:ℝ))).sub g

/-- Continuous interpolation of the prediction with f fixed. -/
noncomputable def curve (f : ℕ) (x : ℝ) := (x+1)/(x+f+2)

theorem slope (f : ℕ) (x : ℝ) (hx : 0 ≤ x) :
    HasDerivAt (curve f) (((f:ℝ)+1)/(x+f+2)^2) x := by
  have h := ((hasDerivAt_id' x).add_const 1).div
    (((hasDerivAt_id' x).add_const (f:ℝ)).add_const 2) (by dsimp; positivity)
  convert h using 1
  · rfl
  · ring

theorem flattening (f : ℕ) :
    Tendsto (fun x : ℝ => ((f:ℝ)+1)/(x+f+2)^2) atTop (𝓝 0) := by
  have h : Tendsto (fun x : ℝ => x+f+2) atTop atTop :=
    tendsto_atTop_mono (fun x => show x ≤ x+(f:ℝ)+2 by
      linarith [Nat.cast_nonneg (α := ℝ) f]) tendsto_id
  exact tendsto_const_nhds.div_atTop ((tendsto_pow_atTop (by decide : (2:ℕ) ≠ 0)).comp h)

theorem worked : predict 98 0 = 99 / 100 := by
  rw [succession]
  norm_num

theorem union_bound (a b : LeanMath.Engine.Event) :
    (a.either b).fast ≤ a.fast + b.fast := by
  rw [LeanMath.Blueprints.union]
  exact sub_le_self _ (mul_nonneg a.lo b.lo)

theorem finite_markov {ι : Type} (d : Finset ι) (w X : ι → ℝ)
    (hw : ∀ i, 0 ≤ w i) (hx : ∀ i, 0 ≤ X i) {a : ℝ} (ha : 0 < a) :
    (∑ i ∈ d, if a ≤ X i then w i else 0) ≤ (∑ i ∈ d, w i * X i) / a := by
  rw [le_div_iff₀ ha, Finset.sum_mul]
  apply Finset.sum_le_sum
  intro i _
  split
  · exact mul_le_mul_of_nonneg_left (by assumption) (hw i)
  · rw [zero_mul]
    exact mul_nonneg (hw i) (hx i)

theorem finite_chebyshev {ι : Type} (d : Finset ι) (w X : ι → ℝ)
    (hw : ∀ i, 0 ≤ w i) (μ : ℝ) {a : ℝ} (ha : 0 < a) :
    (∑ i ∈ d, if a^2 ≤ (X i - μ)^2 then w i else 0) ≤
      (∑ i ∈ d, w i * (X i - μ)^2) / a^2 :=
  finite_markov d w (fun i => (X i - μ)^2) hw (fun i => sq_nonneg _) (by positivity)

theorem threshold (s f : ℕ) (ε : ℝ) :
    1 - predict s f ≤ ε ↔ (f:ℝ) + 1 ≤ ε * ((s:ℝ) + f + 2) := by
  rw [uncertainty, div_le_iff₀ (by positivity : 0 < (s:ℝ) + f + 2)]

theorem continuous_limit (f : ℕ) : Tendsto (curve f) atTop (𝓝 1) := by
  have h : Tendsto (fun x : ℝ => x+f+2) atTop atTop :=
    tendsto_atTop_mono (fun x => show x ≤ x+(f:ℝ)+2 by
      linarith [Nat.cast_nonneg (α := ℝ) f]) tendsto_id
  have g : Tendsto (fun x : ℝ => ((f:ℝ)+1)/(x+f+2)) atTop (𝓝 0) :=
    tendsto_const_nhds.div_atTop h
  have t : Tendsto (fun x : ℝ => 1 - ((f:ℝ)+1)/(x+f+2)) atTop (𝓝 1) := by
    simpa using (tendsto_const_nhds (x := (1:ℝ))).sub g
  apply t.congr'
  filter_upwards [eventually_ge_atTop (0:ℝ)] with x hx
  unfold curve
  field_simp
  ring

variable {S O : Type}

/-- Every trajectory obeying the law has a unique value at each time. -/
theorem trajectory (F : S → S) (u : ℕ → S) (step : ∀ n, u (n+1) = F (u n))
    (n : ℕ) : u n = F^[n] (u 0) := by
  induction n with
  | zero => rfl
  | succ n ih => rw [step, ih, Function.iterate_succ_apply']

theorem determinism (F : S → S) (u v : ℕ → S)
    (hu : ∀ n, u (n+1) = F (u n)) (hv : ∀ n, v (n+1) = F (v n))
    (same : u 0 = v 0) : u = v := by
  funext n
  rw [trajectory F u hu n, trajectory F v hv n, same]

theorem unique_past (F : S → S) (h : Function.Injective F) (n : ℕ) {x y : S}
    (same : F^[n] x = F^[n] y) : x = y :=
  h.iterate n same

theorem lost_past :
    ∃ F : Bool → Bool, F true = F false ∧ true ≠ false :=
  ⟨fun _ => false, rfl, by decide⟩

/-- A partial observation suffices exactly when its fibers agree on the forecast. -/
theorem forecast_iff [Inhabited S] (F : S → S) (observe : S → O) (n : ℕ) :
    (∃ g : O → S, ∀ x, g (observe x) = F^[n] x) ↔
    (∀ x y, observe x = observe y → F^[n] x = F^[n] y) := by
  classical
  constructor
  · rintro ⟨g,hg⟩ x y h
    rw [← hg, ← hg, h]
  · intro agree
    let g (o : O) := if h : ∃ x, observe x = o then F^[n] h.choose else default
    refine ⟨g, fun x => ?_⟩
    have h : ∃ y, observe y = observe x := ⟨x, rfl⟩
    simp only [g, dite_eq_left h]
    exact agree _ _ h.choose_spec

theorem hidden_bit :
    ¬ ∃ g : Unit → Bool, ∀ x : Bool, g () = (!x) := by
  rintro ⟨g,h⟩
  have bad := (h true).symm.trans (h false)
  contradiction

end LeanMath.References
