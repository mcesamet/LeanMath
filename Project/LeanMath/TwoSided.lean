import LeanMath.References

namespace LeanMath.TwoSided

open MeasureTheory Set

structure Law (S : Type) [MeasurableSpace S] where
  row : S → Measure S
  prob : ∀ x, IsProbabilityMeasure (row x)
  measurable : ∀ s : Set S, MeasurableSet s → Measurable (fun x => (row x).real s)

variable {S : Type} [MeasurableSpace S]

def Round (P Q : Law S) (ε : ℝ) : Prop :=
  ∀ x, 1 - ε ≤ ∫ y, (Q.row y).real {x} ∂(P.row x)

def Approx (P : Law S) : Prop :=
  ∀ ε : ℝ, 0 < ε → ∃ Q, Round P Q ε ∧ Round Q P ε

theorem witness (μ : Measure S) [IsProbabilityMeasure μ] (f : S → ℝ)
    (hn : ∀ y, 0 ≤ f y) (h : 1 / 2 < ∫ y, f y ∂μ) : ∃ y, 1 / 2 < f y := by
  by_contra! hb
  have hu : (∫ y, f y ∂μ) ≤ ∫ _ : S, (1 / 2 : ℝ) ∂μ :=
    integral_mono_of_nonneg (Filter.Eventually.of_forall hn) (integrable_const _)
      (Filter.Eventually.of_forall hb)
  exact (not_lt_of_ge (by simpa using hu)) h

variable [MeasurableSingletonClass S]

theorem loss (μ : Measure S) [IsProbabilityMeasure μ] (f : S → ℝ)
    (hn : ∀ y, 0 ≤ f y) (hu : ∀ y, f y ≤ 1) (x : S) :
    (∫ y, f y ∂μ) ≤ 1 - μ.real {x} * (1 - f x) := by
  have hc : Integrable (fun _ : S => (1 : ℝ)) μ := integrable_const _
  have hi := (integrable_const (μ := μ) (1 - f x)).indicator (measurableSet_singleton x)
  refine (integral_mono_of_nonneg (Filter.Eventually.of_forall hn) (hc.sub hi) ?_).trans ?_
  · filter_upwards with y
    by_cases h : y = x
    · simp [h]
    · simpa [h] using hu y
  · simp only [Pi.sub_apply]
    rw [integral_sub hc hi, integral_indicator (measurableSet_singleton x), setIntegral_const,
      integral_const]
    simp

theorem majority (μ : Measure S) [IsProbabilityMeasure μ] {x y : S}
    (hx : 1 / 2 < μ.real {x}) (hy : 1 / 2 < μ.real {y}) : x = y := by
  by_contra h
  have hu : μ.real ({x} ∪ {y}) ≤ 1 := measureReal_le_one
  rw [measureReal_union (disjoint_singleton.mpr h) (measurableSet_singleton y)] at hu
  linarith

variable {P Q : Law S} {ε : ℝ}

theorem pair (h : Round P Q ε) (g : Round Q P ε) (he : ε ≤ 1 / 8) (x : S) :
    ∃ y, 1 / 2 < (Q.row y).real {x} ∧ 1 - 2 * ε ≤ (P.row x).real {y} := by
  let := P.prob x
  obtain ⟨y, hy⟩ := witness (P.row x) (fun y => (Q.row y).real {x})
    (fun _ => measureReal_nonneg) (lt_of_lt_of_le (by linarith) (h x))
  let := Q.prob y
  have hm := (g y).trans (loss (Q.row y) (fun z => (P.row z).real {y})
    (fun _ => measureReal_nonneg) (fun z => by
      let := P.prob z
      exact measureReal_le_one) x)
  have hp : (P.row x).real {y} ≤ 1 := measureReal_le_one
  refine ⟨y, hy, ?_⟩
  nlinarith [mul_nonneg (sub_nonneg.mpr hy.le) (sub_nonneg.mpr hp)]

omit [MeasurableSingletonClass S] in
theorem measurable_choice (P : Law S) (f : S → S)
    (h : ∀ x, 1 / 2 < (P.row x).real {f x}) : Measurable f := by
  intro s hs
  have eq : f ⁻¹' s = {x | 1 / 2 < (P.row x).real s} := by
    ext x
    let := P.prob x
    change f x ∈ s ↔ 1 / 2 < (P.row x).real s
    constructor
    · intro hx
      exact lt_of_lt_of_le (h x) (measureReal_mono (singleton_subset_iff.mpr hx))
    · intro hx
      by_contra hh
      have hc : 1 / 2 < (P.row x).real sᶜ :=
        lt_of_lt_of_le (h x) (measureReal_mono (singleton_subset_iff.mpr hh))
      rw [measureReal_compl hs, probReal_univ] at hc
      linarith
  rw [eq]
  exact measurableSet_lt measurable_const (P.measurable s hs)

theorem permutation (h : Round P Q ε) (g : Round Q P ε) (he : ε ≤ 1 / 8) :
    ∃ π : S ≃ᵐ S, ∀ x, 1 - 2 * ε ≤ (P.row x).real {π x} := by
  choose f hf using pair h g he
  have hf' : ∀ x, 1 / 2 < (P.row x).real {f x} :=
    fun x => lt_of_lt_of_le (by linarith) (hf x).2
  have hfbij : Function.Bijective f := by
    constructor
    · intro x z eq
      let := Q.prob (f z)
      exact majority (Q.row (f z)) (eq ▸ (hf x).1) (hf z).1
    · intro y
      obtain ⟨x, hx, _⟩ := pair g h he y
      let := P.prob x
      exact ⟨x, majority (P.row x) (hf' x) hx⟩
  let e := Equiv.ofBijective f hfbij
  have hi : Measurable e.symm := by
    apply measurable_choice Q
    intro y
    obtain ⟨x, rfl⟩ := e.surjective y
    rw [e.symm_apply_apply]
    exact (hf x).1
  exact ⟨⟨e, measurable_choice P f hf', hi⟩, fun x => (hf x).2⟩

theorem atom (μ : Measure S) [IsProbabilityMeasure μ] (x : S)
    (h : μ.real {x} = 1) : μ = Measure.dirac x := by
  have ha : μ {x} = 1 := by
    simpa [Measure.real_def, ENNReal.ofReal_toReal (measure_ne_top μ {x})] using
      congrArg ENNReal.ofReal h
  ext s hs
  by_cases hx : x ∈ s
  · rw [Measure.dirac_apply_of_mem hx]
    exact le_antisymm prob_le_one (ha ▸ measure_mono (singleton_subset_iff.mpr hx))
  · have hz : μ.real {x}ᶜ = 0 := by
      rw [measureReal_compl (measurableSet_singleton x), probReal_univ, h, sub_self]
    have hz' : μ {x}ᶜ = 0 := by
      simpa [Measure.real_def, ENNReal.ofReal_toReal (measure_ne_top μ {x}ᶜ)] using
        congrArg ENNReal.ofReal hz
    rw [measure_mono_null (subset_compl_comm.mp (singleton_subset_iff.mpr hx)) hz',
      Measure.dirac_apply' _ hs]
    simp [hx]

theorem rigidity (h : Approx P) :
    ∃ π : S ≃ᵐ S, ∀ x, P.row x = Measure.dirac (π x) := by
  obtain ⟨Q, a, b⟩ := h (1 / 8) (by norm_num)
  obtain ⟨π, hp⟩ := permutation a b le_rfl
  refine ⟨π, fun x => ?_⟩
  let := P.prob x
  apply atom
  apply le_antisymm measureReal_le_one
  by_contra! hh
  let δ := (1 - (P.row x).real {π x}) / 8
  have hd : 0 < δ := by unfold δ; linarith
  have hu : δ ≤ 1 / 8 := by unfold δ; linarith [hp x]
  obtain ⟨R, c, d⟩ := h δ hd
  obtain ⟨y, _, hy⟩ := pair c d hu x
  have eq : y = π x := majority (P.row x) (by linarith) (by linarith [hp x])
  rw [eq] at hy
  unfold δ at hy
  linarith

noncomputable def pureLaw (π : S ≃ᵐ S) : Law S where
  row x := Measure.dirac (π x)
  prob _ := inferInstance
  measurable s hs := by
    simp only [Measure.real_def, Measure.dirac_apply' _ hs, indicator, Pi.one_apply,
      apply_ite ENNReal.toReal]
    exact Measurable.ite (π.measurable hs) measurable_const measurable_const

theorem equivalence :
    Approx P ↔ ∃ π : S ≃ᵐ S, ∀ x, P.row x = Measure.dirac (π x) := by
  refine ⟨rigidity, ?_⟩
  rintro ⟨π, hp⟩ ε he
  refine ⟨pureLaw π.symm, ?_, ?_⟩
  · intro x
    simp [pureLaw, hp, Measure.real_def, he.le]
  · intro y
    simp [pureLaw, hp, Measure.real_def, he.le]


open Filter Topology

/-- Time-homogeneous stochastic evolution, with no assumed inverse. -/
structure Evolution (S : Type) [MeasurableSpace S] where
  atTime : ℕ → Law S
  zero : ∀ x, (atTime 0).row x = Measure.dirac x
  compose : ∀ m n x s, MeasurableSet s →
    ((atTime (m+n)).row x).real s =
      ∫ y, ((atTime n).row y).real s ∂((atTime m).row x)

variable (T : Evolution S)

/-- A common sequence of scheduled positive times. The convergence need
not be uniform in the initial state. These are not random hitting times. -/
def Returns : Prop :=
  ∃ k : ℕ → ℕ, Tendsto k atTop atTop ∧
    ∀ x, Tendsto (fun n => ((T.atTime (k n + 1)).row x).real {x}) atTop (𝓝 1)

theorem return_atom (h : Returns T) (x : S) :
    ∃ y, ((T.atTime 1).row x).real {y} = 1 := by
  obtain ⟨k, _, hr⟩ := h
  let P := T.atTime 1
  let Q := fun n => T.atTime (k n)
  let := P.prob x
  by_contra! bad
  have fades (y : S) : Tendsto (fun n => ((Q n).row y).real {x}) atTop (𝓝 0) := by
    have hp : (P.row x).real {y} < 1 := lt_of_le_of_ne measureReal_le_one (bad y)
    have hd : 0 < 1 - (P.row x).real {y} := sub_pos.mpr hp
    have hb := (tendsto_const_nhds (x := (1:ℝ)) |>.sub (hr y)).div_const
      (1 - (P.row x).real {y})
    rw [sub_self, zero_div] at hb
    refine tendsto_of_tendsto_of_tendsto_of_le_of_le tendsto_const_nhds hb
      (fun n => measureReal_nonneg) (fun n => ?_)
    let := (Q n).prob y
    have hl := loss ((Q n).row y) (fun z => (P.row z).real {y})
      (fun _ => measureReal_nonneg) (fun z => by let := P.prob z; exact measureReal_le_one) x
    dsimp only
    rw [le_div_iff₀ hd, T.compose (k n) 1 y _ (measurableSet_singleton y)]
    change _ ≤ 1 - ∫ z, (P.row z).real {y} ∂((Q n).row y)
    linarith
  have hc := tendsto_integral_of_dominated_convergence
    (μ := P.row x) (F := fun n y => ((Q n).row y).real {x}) (f := fun _ => (0:ℝ))
    (fun _ => 1)
    (fun n => ((Q n).measurable _ (measurableSet_singleton x)).aestronglyMeasurable)
    (integrable_const _) (fun n => Eventually.of_forall fun y => by
      let := (Q n).prob y
      rw [Real.norm_of_nonneg measureReal_nonneg]
      exact measureReal_le_one) (Eventually.of_forall fades)
  rw [integral_zero] at hc
  have hd := hr x
  have eq (n : ℕ) : ((T.atTime (k n + 1)).row x).real {x} =
      ∫ y, ((Q n).row y).real {x} ∂(P.row x) := by
    rw [Nat.add_comm, T.compose 1 (k n) x _ (measurableSet_singleton x)]
  simp only [eq] at hd
  exact zero_ne_one (tendsto_nhds_unique hc hd)

theorem return_law (h : Returns T) :
    ∃ f : S → S, Measurable f ∧ ∀ n x, (T.atTime n).row x = Measure.dirac (f^[n] x) := by
  choose f hf using return_atom T h
  have hm : Measurable f := measurable_choice (T.atTime 1) f (by
    intro x
    rw [hf x]
    norm_num)
  have hp (x : S) : (T.atTime 1).row x = Measure.dirac (f x) := by
    let := (T.atTime 1).prob x
    exact atom _ _ (hf x)
  refine ⟨f, hm, ?_⟩
  intro n x
  induction n with
  | zero => exact T.zero x
  | succ n ih =>
    let := (T.atTime (n+1)).prob x
    apply atom
    rw [T.compose n 1 x _ (measurableSet_singleton _), ih, integral_dirac, hp,
      Function.iterate_succ_apply']
    simp [Measure.real_def]

/-- Each orbit has its own positive period. A common finite period is unnecessary. -/
def Cycles (f : S → S) : Prop := ∀ x, ∃ n, 0 < n ∧ Function.IsPeriodicPt f n x

theorem return_iff :
    Returns T ↔ ∃ f : S → S, Measurable f ∧ Cycles f ∧
      ∀ n x, (T.atTime n).row x = Measure.dirac (f^[n] x) := by
  constructor
  · intro h
    obtain ⟨f,hm,hf⟩ := return_law T h
    refine ⟨f,hm,?_,hf⟩
    obtain ⟨k, _, hr⟩ := h
    intro x
    obtain ⟨n, hn⟩ := ((hr x).eventually (lt_mem_nhds (by norm_num : (0:ℝ) < 1))).exists
    refine ⟨k n + 1,Nat.succ_pos _,?_⟩
    change f^[k n + 1] x = x
    by_contra bad
    change 0 < ((T.atTime (k n + 1)).row x).real {x} at hn
    rw [hf] at hn
    rw [Function.iterate_succ_apply] at bad
    simp [Measure.real_def, Measure.dirac_apply' _ (measurableSet_singleton x), bad] at hn
  · rintro ⟨f,_,hc,hf⟩
    refine ⟨fun n => (n+1).factorial - 1, tendsto_atTop_mono (fun n => ?_) tendsto_id, ?_⟩
    · change n ≤ (n+1).factorial - 1
      have := Nat.self_le_factorial (n+1)
      omega
    · intro x
      obtain ⟨m, hm, hp⟩ := hc x
      apply tendsto_const_nhds.congr'
      filter_upwards [eventually_ge_atTop m] with n hn
      rw [Nat.sub_add_cancel (Nat.factorial_pos _), hf]
      obtain ⟨d, he⟩ := Nat.dvd_factorial hm (by omega : m ≤ n+1)
      have eq : f^[(n+1).factorial] x = x := he.symm ▸ hp.mul_const d
      simp [eq, Measure.real_def]

omit [MeasurableSpace S] [MeasurableSingletonClass S] in
theorem cycle_bijection {f : S → S} (h : Cycles f) : Function.Bijective f := by
  constructor
  · intro x y he
    obtain ⟨a,ha,hx⟩ := h x
    obtain ⟨b,hb,hy⟩ := h y
    have eq : f^[a*b] x = f^[a*b] y := by
      obtain ⟨n, hn⟩ := Nat.exists_eq_succ_of_ne_zero (Nat.mul_pos ha hb).ne'
      rw [hn, Function.iterate_succ_apply, Function.iterate_succ_apply, he]
    exact (hx.mul_const b).symm.trans (eq.trans (hy.const_mul a))
  · intro y
    obtain ⟨a,ha,hy⟩ := h y
    obtain ⟨n, rfl⟩ := Nat.exists_eq_succ_of_ne_zero ha.ne'
    exact ⟨f^[n] y, (Function.iterate_succ_apply' f n y).symm.trans hy⟩

def History (P : Law S) (u : ℤ → S) : Prop :=
  ∀ t, 0 < (P.row (u t)).real {u (t+1)}

omit [MeasurableSpace S] [MeasurableSingletonClass S] in
theorem orbit (π : Equiv.Perm S) (x : S) :
    ∃! u : ℤ → S, u 0 = x ∧ ∀ t, u (t+1) = π (u t) := by
  let v := fun t : ℤ => (π ^ t) x
  have hv (t : ℤ) : v (t+1) = π (v t) := by
    unfold v
    rw [add_comm, zpow_add, zpow_one, Equiv.Perm.mul_apply]
  refine ⟨v, ⟨by simp [v], hv⟩, ?_⟩
  rintro u ⟨hu,hs⟩
  funext t
  induction t using Int.induction_on with
  | zero => simp [hu, v]
  | succ n ih => rw [hs,ih,hv]
  | pred n ih =>
    apply π.injective
    rw [← hs, ← hv, sub_add_cancel]
    exact ih

/-- No transition function is a premise. The history exists as well as being unique. -/
theorem unique_history (h : Returns T) (x : S) :
    ∃! u : ℤ → S, u 0 = x ∧ History (T.atTime 1) u := by
  obtain ⟨f, _, hc, hf⟩ := (return_iff T).mp h
  let π := Equiv.ofBijective f (cycle_bijection hc)
  have eq (u : ℤ → S) : History (T.atTime 1) u ↔ ∀ t, u (t+1) = π (u t) := by
    unfold History
    apply forall_congr'
    intro t
    rw [hf, Function.iterate_one]
    change 0 < (Measure.dirac (f (u t))).real {u (t+1)} ↔ u (t+1) = f (u t)
    by_cases he : f (u t) = u (t+1)
    · simp [Measure.real_def, he]
    · simp [Measure.real_def, Measure.dirac_apply' _ (measurableSet_singleton _), he, Ne.symm he]
  simp_rw [eq]
  exact orbit π x

/-- A fresh fair bit at every positive step also satisfies the evolution laws. -/
noncomputable def coin : Measure Bool :=
  (2 : ENNReal)⁻¹ • Measure.dirac false + (2 : ENNReal)⁻¹ • Measure.dirac true

theorem coin_prob : IsProbabilityMeasure coin := by
  constructor
  simp [coin, ENNReal.inv_two_add_inv_two]

theorem fair (x : Bool) : coin.real {x} = 1 / 2 := by
  cases x <;> norm_num [coin, Measure.real_def, Measure.dirac_apply, Set.indicator]

noncomputable def toss : Law Bool where
  row _ := coin
  prob _ := coin_prob
  measurable _ _ := measurable_const

noncomputable def independent : Evolution Bool where
  atTime n := if n = 0 then pureLaw (MeasurableEquiv.refl Bool) else toss
  zero _ := rfl
  compose m n x s hs := by
    cases m with
    | zero => simp [pureLaw]
    | succ m =>
      let := coin_prob
      cases n with
      | zero =>
        simp only [Nat.add_zero, Nat.succ_ne_zero, ↓reduceIte, toss, pureLaw,
          MeasurableEquiv.refl_apply]
        have eq (y : Bool) : (Measure.dirac y).real s = s.indicator (fun _ => (1:ℝ)) y := by
          by_cases hy : y ∈ s <;> simp [Measure.real_def, Measure.dirac_apply' _ hs, hy]
        simp_rw [eq]
        rw [integral_indicator hs, setIntegral_const]
        simp
      | succ n => simp only [Nat.add_succ, Nat.succ_ne_zero, ↓reduceIte, toss, integral_const,
          probReal_univ, one_smul]

theorem branching :
    ∃ T : Evolution Bool, (∀ x y, ((T.atTime 1).row x).real {y} = 1 / 2) ∧
      (¬ Returns T) ∧ ∃ u v, History (T.atTime 1) u ∧ History (T.atTime 1) v ∧
        u 0 = v 0 ∧ u 1 ≠ v 1 := by
  have ok (u : ℤ → Bool) : History (independent.atTime 1) u := by
    intro t
    change 0 < coin.real {u (t+1)}
    rw [fair]
    norm_num
  refine ⟨independent, fun _ y => fair y, ?_, fun _ => false, fun t => decide (t ≠ 0),
    ok _, ok _, rfl, by decide⟩
  intro h
  obtain ⟨y, hy⟩ := return_atom independent h false
  change coin.real {y} = 1 at hy
  rw [fair] at hy
  norm_num at hy

end LeanMath.TwoSided
