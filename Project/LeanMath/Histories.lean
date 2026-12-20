import LeanMath.References

/-! Identifiability of a law of motion from binary histories.
The complete deterministic state includes a real seed. The observer sees only bits. -/
namespace LeanMath.Histories

open Set MeasureTheory

structure Rule where
  p : List Bool → ℝ
  bounds : ∀ h, 0 ≤ p h ∧ p h ≤ 1

def Full (q : Rule) : Prop := ∀ h, 0 < q.p h ∧ q.p h < 1

noncomputable def weight (q : Rule) (h : List Bool) (b : Bool) : ℝ :=
  if b then q.p h else 1 - q.p h

/-- Product of conditional probabilities, in chronological order. -/
noncomputable def chance (q : Rule) (h : List Bool) : List Bool → ℝ
  | [] => 1
  | b :: w => weight q h b * chance q (h ++ [b]) w

theorem positive (q : Rule) (hq : Full q) (h w : List Bool) : 0 < chance q h w := by
  induction w generalizing h with
  | nil => simp [chance]
  | cons b w ih =>
    rw [chance]
    apply mul_pos _ (ih _)
    cases b
    · exact sub_pos.mpr (hq h).2
    · exact (hq h).1

theorem extend (q : Rule) (h w : List Bool) (b : Bool) :
    chance q h (w ++ [b]) = chance q h w * weight q (h ++ w) b := by
  induction w generalizing h with
  | nil => simp [chance]
  | cons a w ih =>
    simp only [List.cons_append, chance, ih, List.append_assoc, List.nil_append, mul_assoc]

theorem consistent (q : Rule) (h w : List Bool) :
    chance q h (w ++ [true]) + chance q h (w ++ [false]) = chance q h w := by
  rw [extend, extend]
  simp only [weight, ite_true, Bool.false_eq_true, ite_false]
  ring

structure Window where
  lo : ℝ
  hi : ℝ
  hist : List Bool

def start : Window := ⟨0, 1, []⟩

noncomputable def cut (q : Rule) (a : Window) := a.lo + (a.hi - a.lo) * q.p a.hist

noncomputable def child (q : Rule) (a : Window) (b : Bool) : Window :=
  if b then ⟨a.lo, cut q a, a.hist ++ [b]⟩ else ⟨cut q a, a.hi, a.hist ++ [b]⟩

noncomputable def follow (q : Rule) (a : Window) : List Bool → Window
  | [] => a
  | b :: w => follow q (child q a b) w

theorem cut_bounds (q : Rule) (a : Window) (ha : a.lo ≤ a.hi) :
    a.lo ≤ cut q a ∧ cut q a ≤ a.hi := by
  have h := q.bounds a.hist
  have hn := sub_nonneg.mpr ha
  unfold cut
  constructor
  · exact le_add_of_nonneg_right (mul_nonneg hn h.1)
  · linarith [mul_le_mul_of_nonneg_left h.2 hn]

theorem child_bounds (q : Rule) (a : Window) (ha : a.lo ≤ a.hi) (b : Bool) :
    (child q a b).lo ≤ (child q a b).hi := by
  cases b
  · exact (cut_bounds q a ha).2
  · exact (cut_bounds q a ha).1

theorem child_width (q : Rule) (a : Window) (b : Bool) :
    (child q a b).hi - (child q a b).lo = (a.hi-a.lo) * weight q a.hist b := by
  cases b <;> simp [child, cut, weight]
  ring

theorem width (q : Rule) (a : Window) (w : List Bool) :
    (follow q a w).hi - (follow q a w).lo = (a.hi-a.lo) * chance q a.hist w := by
  induction w generalizing a with
  | nil => simp [follow, chance]
  | cons b w ih =>
    have h : (child q a b).hist = a.hist ++ [b] := by cases b <;> rfl
    rw [follow, ih, child_width, h, chance, mul_assoc]

theorem nested (q : Rule) (a : Window) (ha : a.lo ≤ a.hi) (w : List Bool) :
    a.lo ≤ (follow q a w).lo ∧ (follow q a w).lo ≤ (follow q a w).hi ∧
      (follow q a w).hi ≤ a.hi := by
  induction w generalizing a with
  | nil => exact ⟨le_rfl, ha, le_rfl⟩
  | cons b w ih =>
    rw [follow]
    obtain ⟨hl,hm,hr⟩ := ih _ (child_bounds q a ha b)
    have h := cut_bounds q a ha
    cases b
    · exact ⟨h.1.trans hl, hm, hr⟩
    · exact ⟨hl, hm, hr.trans h.2⟩

/-- One autonomous evolution, with no source of new random draws. -/
noncomputable def bit (q : Rule) (z : ℝ × Window) : Bool := decide (z.1 < cut q z.2)
noncomputable def advance (q : Rule) (z : ℝ × Window) : ℝ × Window :=
  (z.1, child q z.2 (bit q z))

def record {S : Type} (F : S → S) (read : S → Bool) : ℕ → S → List Bool
  | 0, _ => []
  | n+1, z => read z :: record F read n (F z)

theorem select_child (q : Rule) (a : Window) (ha : a.lo ≤ a.hi) (r : ℝ) (b : Bool) :
    (r ∈ Ico a.lo a.hi ∧ bit q (r,a) = b) ↔
      r ∈ Ico (child q a b).lo (child q a b).hi := by
  obtain ⟨hl,hu⟩ := cut_bounds q a ha
  cases b
  · simp only [mem_Ico, child, Bool.false_eq_true, ite_false, bit, decide_eq_false_iff_not, not_lt]
    exact ⟨fun h => ⟨h.2,h.1.2⟩, fun h => ⟨⟨hl.trans h.1,h.2⟩,h.1⟩⟩
  · simp only [mem_Ico, child, ite_true, bit, decide_eq_true_eq]
    exact ⟨fun h => ⟨h.1.1,h.2⟩, fun h => ⟨⟨h.1,h.2.trans_le hu⟩,h.2⟩⟩

theorem cylinder (q : Rule) (a : Window) (ha : a.lo ≤ a.hi) (w : List Bool) (r : ℝ) :
    (r ∈ Ico a.lo a.hi ∧ record (advance q) (bit q) w.length (r,a) = w) ↔
      r ∈ Ico (follow q a w).lo (follow q a w).hi := by
  induction w generalizing a with
  | nil => simp [follow, record]
  | cons b w ih =>
    rw [follow, ← ih _ (child_bounds q a ha b), ← select_child q a ha r b]
    simp only [List.length_cons, record, List.cons.injEq, advance]
    constructor
    · rintro ⟨hr,hb,ht⟩
      subst b
      exact ⟨⟨hr,rfl⟩,ht⟩
    · rintro ⟨⟨hr,hb⟩,ht⟩
      subst b
      exact ⟨hr,rfl,ht⟩

/-- A uniform initial seed generates precisely the same finite word probabilities. -/
theorem same_law (q : Rule) (w : List Bool) :
    volume.real {r : ℝ | r ∈ Ico 0 1 ∧
      record (advance q) (bit q) w.length (r,start) = w} = chance q [] w := by
  have ha : start.lo ≤ start.hi := zero_le_one
  have e : {r : ℝ | r ∈ Ico 0 1 ∧ record (advance q) (bit q) w.length (r,start) = w} =
      Ico (follow q start w).lo (follow q start w).hi :=
    Set.ext (cylinder q start ha w)
  rw [e, Real.volume_real_Ico, max_eq_left (sub_nonneg.mpr (nested q start ha w).2.1),
    width]
  simp [start]

/-- A deterministic realization with measurable observation events, at every horizon. -/
def Realizes {S : Type} (q : Rule) (F : S → S) (read : S → Bool) (init : ℝ → S) : Prop :=
  ∀ w : List Bool, MeasurableSet {r : ℝ | r ∈ Ico 0 1 ∧ record F read w.length (init r) = w} ∧
    volume.real {r : ℝ | r ∈ Ico 0 1 ∧ record F read w.length (init r) = w} = chance q [] w

theorem realization (q : Rule) :
    Realizes q (advance q) (bit q) (fun r => (r,start)) := by
  intro w
  refine ⟨?_, same_law q w⟩
  have e : {r : ℝ | r ∈ Ico 0 1 ∧ record (advance q) (bit q) w.length (r,start) = w} =
      Ico (follow q start w).lo (follow q start w).hi :=
    Set.ext (cylinder q start zero_le_one w)
  rw [e]
  exact measurableSet_Ico

noncomputable def laplace : Rule where
  p h := References.predict (h.count true) (h.count false)
  bounds h := by
    have p := References.finite_uncertainty (h.count true) (h.count false)
    exact ⟨p.1.le, p.2.le⟩

theorem laplace_full : Full laplace :=
  fun h => References.finite_uncertainty (h.count true) (h.count false)

/-- Ratios of cylinder measures recover the rule of succession at every history. -/
theorem laplace_conditional (w : List Bool) :
    let mass := fun v : List Bool => volume.real {r : ℝ | r ∈ Ico 0 1 ∧
      record (advance laplace) (bit laplace) v.length (r,start) = v}
    mass (w ++ [true]) / mass w =
      ((w.count true : ℝ)+1) / ((w.count true : ℝ)+w.count false+2) := by
  dsimp only
  rw [same_law, same_law, extend, List.nil_append, mul_div_cancel_left₀ _
    (positive laplace laplace_full [] w).ne']
  exact References.succession _ _

/-- A decision based even on the entire table of finite word probabilities cannot
separate the branching model from this deterministic hidden-state realization. -/
theorem no_separator (q : Rule) (hq : Full q) :
    ¬ ∃ test : (List Bool → ℝ) → Prop,
      (∀ p : Rule, Full p → test (chance p [])) ∧
      (∀ p : Rule, ¬ test (fun w => volume.real {r : ℝ | r ∈ Ico 0 1 ∧
        record (advance p) (bit p) w.length (r,start) = w})) := by
  rintro ⟨test,hb,hd⟩
  apply hd q
  simp_rw [same_law]
  exact hb q hq

theorem all_records {S : Type} {q : Rule} (hq : Full q)
    {F : S → S} {read : S → Bool} {init : ℝ → S} (model : Realizes q F read init)
    (w : List Bool) : ∃ z, record F read w.length z = w := by
  by_contra h
  have e : {r : ℝ | r ∈ Ico 0 1 ∧ record F read w.length (init r) = w} = ∅ := by
    ext r
    exact iff_of_false (fun hr => h ⟨init r, hr.2⟩) (notMem_empty r)
  have bad := (model w).2
  rw [e, measureReal_empty] at bad
  exact (positive q hq [] w).ne bad

theorem state_bound {S : Type} [Fintype S] (F : S → S) (read : S → Bool) (n : ℕ)
    (cover : ∀ w : List Bool, w.length = n → ∃ z, record F read n z = w) :
    2^n ≤ Fintype.card S := by
  have witness (a : Fin n → Bool) : ∃ z, record F read n z = List.ofFn a :=
    cover _ List.length_ofFn
  choose g hg using witness
  have hinj : Function.Injective g := by
    intro a b h
    apply List.ofFn_injective
    rw [← hg a, ← hg b, h]
  simpa using Fintype.card_le_of_injective g hinj

theorem no_finite_realization {S : Type} [Fintype S] {q : Rule} (hq : Full q)
    (F : S → S) (read : S → Bool) (init : ℝ → S) : ¬ Realizes q F read init := by
  intro model
  have h := state_bound F read (Fintype.card S) (by
    intro w hw
    rw [← hw]
    exact all_records hq model w)
  exact (Nat.lt_two_pow_self).not_ge h


/-- The lower bound for coverage is exact. A shift register needs just n bits. -/
def headBit (n : ℕ) (v : Fin n → Bool) : Bool :=
  if h : 0 < n then v ⟨0,h⟩ else false

def shift (n : ℕ) (v : Fin n → Bool) (i : Fin n) : Bool :=
  if h : i.val + 1 < n then v ⟨i.val+1,h⟩ else false

theorem shift_record (n : ℕ) (w : List Bool) (hw : w.length ≤ n) (v : Fin n → Bool)
    (agree : ∀ i (hi : i < w.length), v ⟨i,hi.trans_le hw⟩ = w[i]) :
    record (shift n) (headBit n) w.length v = w := by
  induction w generalizing v with
  | nil => rfl
  | cons b w ih =>
    have h0 : 0 < (b :: w).length := Nat.succ_pos _
    rw [List.length_cons, record, List.cons.injEq]
    constructor
    · unfold headBit
      rw [dite_eq_left (h0.trans_le hw)]
      exact agree 0 h0
    · apply ih (Nat.le_of_succ_le hw)
      intro i hi
      have ht : i + 1 < (b :: w).length := Nat.succ_lt_succ hi
      unfold shift
      simp only [dite_eq_left (ht.trans_le hw)]
      exact agree (i+1) ht

theorem sharp_coverage (n : ℕ) :
    Fintype.card (Fin n → Bool) = 2^n ∧
      ∀ w : List Bool, w.length = n → ∃ z, record (shift n) (headBit n) n z = w := by
  refine ⟨by simp, ?_⟩
  intro w he
  subst n
  exact ⟨fun i => w[i.val], shift_record _ w le_rfl _ (fun _ _ => rfl)⟩

/-- Adjoin an integer clock. Unlike erasing history, this dynamics is invertible. -/
def tick : (ℝ × ℤ) ≃ (ℝ × ℤ) where
  toFun z := (z.1,z.2+1)
  invFun z := (z.1,z.2-1)
  left_inv z := by simp
  right_inv z := by simp

noncomputable def observe (q : Rule) (z : ℝ × ℤ) : Bool :=
  bit q ((advance q)^[z.2.toNat] (z.1,start))

theorem clock_record (q : Rule) (r : ℝ) (t n : ℕ) :
    record tick (observe q) n (r,t) =
      record (advance q) (bit q) n ((advance q)^[t] (r,start)) := by
  induction n generalizing t with
  | zero => rfl
  | succ n ih =>
    rw [record, record]
    have e : tick (r,t) = (r, ((t+1:ℕ) : ℤ)) := by simp [tick]
    rw [e, ih, Function.iterate_succ_apply']
    rfl

theorem reversible_realization (q : Rule) :
    Realizes q tick (observe q) (fun r => (r,0)) := by
  intro w
  have e : ∀ r : ℝ, record tick (observe q) w.length (r,0) =
      record (advance q) (bit q) w.length (r,start) := by
    intro r
    simpa using clock_record q r 0 w.length
  simp only [e]
  exact realization q w

theorem laplace_ambiguity :
    Full laplace ∧ (∃ F : (ℝ × ℤ) ≃ (ℝ × ℤ), ∃ read init, Realizes laplace F read init) ∧
      (∀ (S : Type) [Fintype S] (F : S → S) (read : S → Bool) (init : ℝ → S),
        ¬ Realizes laplace F read init) :=
  ⟨laplace_full, ⟨tick, observe laplace, _, reversible_realization laplace⟩,
    fun _ _ F read init => no_finite_realization laplace_full F read init⟩


theorem count_bits (h : List Bool) :
    (h.count true : ℝ) + h.count false = h.length := by
  induction h with
  | nil => simp
  | cons b h ih => cases b <;> simp <;> linarith

theorem branch_bound (h : List Bool) (b : Bool) :
    weight laplace h b ≤ ((h.length : ℝ)+1) / (h.length+2) := by
  have hc := count_bits h
  unfold weight laplace
  dsimp only
  rw [References.succession, hc]
  cases b <;> simp only [Bool.false_eq_true, ↓reduceIte] <;>
    field_simp <;> linarith [Nat.cast_nonneg (α := ℝ) (h.count true),
      Nat.cast_nonneg (α := ℝ) (h.count false)]

theorem word_bound (h w : List Bool) :
    chance laplace h w ≤ ((h.length : ℝ)+1) / (h.length+w.length+1) := by
  induction w generalizing h with
  | nil => simp [chance, div_self (by positivity : (h.length : ℝ) + 1 ≠ 0)]
  | cons b w ih =>
    rw [chance]
    refine (mul_le_mul (branch_bound h b) (ih (h ++ [b]))
      (positive laplace laplace_full _ _).le (by positivity)).trans ?_
    simp only [List.length_append, List.length_cons, List.length_nil, Nat.cast_add,
      Nat.cast_one, zero_add]
    apply le_of_eq
    field_simp
    ring

theorem sharp_word (n : ℕ) :
    chance laplace [] (List.replicate n true) = 1 / ((n : ℝ)+1) := by
  induction n with
  | zero => simp [chance]
  | succ n ih =>
    rw [List.replicate_succ', extend, ih, List.nil_append]
    have hn : (List.replicate n true).count false = 0 := by
      simpa using count_bits (List.replicate n true)
    simp [weight, laplace, References.succession, hn]
    field_simp
    ring

theorem record_length {S : Type} (F : S → S) (read : S → Bool) (z : S) (n : ℕ) :
    (record F read n z).length = n := by
  induction n generalizing z with
  | zero => rfl
  | succ n ih => simp [record, ih]

/-- No individual hidden state can have positive initial probability. -/
theorem null_fiber {S : Type} {F : S → S} {read : S → Bool} {init : ℝ → S}
    (h : Realizes laplace F read init) (z : S) :
    volume {r : ℝ | r ∈ Ico 0 1 ∧ init r = z} = 0 := by
  let A := {r : ℝ | r ∈ Ico 0 1 ∧ init r = z}
  have sub : A ⊆ Ico (0 : ℝ) 1 := fun _ hr => hr.1
  have hf : volume (Ico (0 : ℝ) 1) ≠ ⊤ := by simp
  have hn := ne_top_of_le_ne_top hf (measure_mono sub)
  have bound (n : ℕ) : volume.real A ≤ 1 / ((n : ℝ) + 1) := by
    let w := record F read n z
    have hw : w.length = n := record_length _ _ _ _
    let B := {r : ℝ | r ∈ Ico 0 1 ∧ record F read w.length (init r) = w}
    have hb : volume B ≠ ⊤ := ne_top_of_le_ne_top hf (measure_mono fun _ hr => hr.1)
    have hab : A ⊆ B := by
      rintro r ⟨hr,he⟩
      exact ⟨hr, by rw [he, hw]⟩
    apply (measureReal_mono hab hb).trans
    rw [show volume.real B = _ from (h w).2]
    simpa [hw] using word_bound [] w
  have hz : volume.real A = 0 := by
    by_contra he
    have hp : 0 < volume.real A := lt_of_le_of_ne measureReal_nonneg (Ne.symm he)
    obtain ⟨n, hn'⟩ := exists_nat_gt (1 / volume.real A)
    have hl := (div_lt_iff₀ hp).mp hn'
    have hu := (le_div_iff₀ (by positivity : (0:ℝ) < n + 1)).mp (bound n)
    nlinarith
  change volume A = 0
  simpa [Measure.real_def, ENNReal.ofReal_toReal hn] using congrArg ENNReal.ofReal hz

theorem no_countable_realization {S : Type} [Countable S]
    (F : S → S) (read : S → Bool) (init : ℝ → S) : ¬ Realizes laplace F read init := by
  intro h
  have hz := measure_iUnion_null (fun z => null_fiber h z)
  have sub : Ico (0:ℝ) 1 ⊆ ⋃ z : S, {r : ℝ | r ∈ Ico 0 1 ∧ init r = z} :=
    fun r hr => mem_iUnion.mpr ⟨init r, hr, rfl⟩
  have hh := measure_mono_null sub hz
  simp at hh

end LeanMath.Histories
