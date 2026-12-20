import LeanMath.Certainty
import LeanMath.Histories

/-! Joint prediction at one expected error. A forecast is one whole binary word.
The pointwise marginals refer to a fixed initial history, before future observations.
The factors in the all-success product are conditional on successive successes. -/
namespace LeanMath.Horizon
noncomputable section
open LeanMath.Histories Filter Topology Real Finset

def misses (h : List Bool) : ℝ := (h.count false : ℝ) + 1
def total (h : List Bool) : ℝ := (h.length : ℝ) + 2

/-- Failure at position j+1, averaging over the preceding j outcomes. -/
def marginal (q : Rule) (h : List Bool) : ℕ → ℝ
  | 0 => 1 - q.p h
  | j+1 => q.p h * marginal q (h ++ [true]) j +
      (1-q.p h) * marginal q (h ++ [false]) j

theorem next_error (h : List Bool) : 1 - laplace.p h = misses h / total h := by
  unfold laplace
  dsimp only
  rw [References.succession]
  unfold misses total
  rw [← count_bits]
  field_simp
  ring

theorem every_position (h : List Bool) (j : ℕ) :
    marginal laplace h j = misses h / total h := by
  induction j generalizing h with
  | zero => exact next_error h
  | succ j ih =>
    rw [marginal, ih, ih, next_error, show laplace.p h = 1 - misses h / total h by
      linarith [next_error h]]
    simp [misses,total,List.count_append]
    field_simp
    ring

def block (b : ℝ) (m : ℕ) :=
  ∏ j ∈ range m, (1 - b / (b*m+j))

/-- These hypotheses have a witness for each positive integer b and m ≥ 2. -/
def Calibrated (h : List Bool) (m : ℕ) := total h = misses h * m

theorem construct (b m : ℕ) (hb : 1 ≤ b) (hm : 2 ≤ m) :
    ∃ h, Calibrated h m ∧ misses h = b := by
  have hd := Nat.mul_le_mul_left b hm
  have hb' : b ≤ b * (m-1) := by
    simpa using Nat.mul_le_mul_left b (show 1 ≤ m-1 by omega)
  let h := List.replicate (b*(m-1)-1) true ++ List.replicate (b-1) false
  have he : misses h = b := by
    simp [h,misses,List.count_append,List.count_replicate,Nat.cast_sub hb]
  refine ⟨h,?_,he⟩
  rw [Calibrated, he, total]
  simp only [h,List.length_append,List.length_replicate]
  have eq : b*(m-1)-1 + (b-1) + 2 = b*m := by rw [Nat.mul_sub]; omega
  exact_mod_cast eq

theorem one_expected (h : List Bool) (m : ℕ) (hc : Calibrated h m) :
    (∀ j, marginal laplace h j = 1/(m:ℝ)) ∧
    (∑ j ∈ range m, marginal laplace h j) = 1 := by
  have hb : 0 < misses h := by unfold misses; positivity
  have ht : 0 < total h := by unfold total; positivity
  have he (j : ℕ) : marginal laplace h j = 1/(m:ℝ) := by
    rw [every_position,hc]
    field_simp
  refine ⟨he,?_⟩
  have hm : (m:ℝ) ≠ 0 := by rw [hc] at ht; exact right_ne_zero_of_mul ht.ne'
  simp [he,hm]

theorem word_product (h : List Bool) (k : ℕ) :
    chance laplace h (List.replicate k true) =
      ∏ j ∈ range k, (1 - misses h / (total h+j)) := by
  induction k with
  | zero => simp [chance]
  | succ k ih =>
    rw [List.replicate_succ', extend, ih, prod_range_succ]
    congr 1
    change laplace.p _ = _
    rw [show ∀ a, laplace.p a = 1 - misses a / total a from
      fun a => by linarith [next_error a]]
    simp [misses,total,List.count_append,List.count_replicate]
    ring

theorem joint (h : List Bool) (m : ℕ) (hc : Calibrated h m) :
    chance laplace h (List.replicate m true) = block (misses h) m := by
  rw [word_product,hc]; rfl

theorem most_likely (h w : List Bool) (hh : 2 * misses h ≤ total h) :
    chance laplace h w ≤ chance laplace h (List.replicate w.length true) := by
  induction w using List.reverseRecOn with
  | nil => exact le_rfl
  | append_singleton w c ih =>
    simp only [List.length_append, List.length_singleton, List.replicate_succ',extend]
    refine mul_le_mul ih ?_ ?_ (positive _ laplace_full _ _).le
    · have hu : (w.count false : ℝ) ≤ w.length := by
        linarith [count_bits w, Nat.cast_nonneg (α := ℝ) (w.count true)]
      have hn : 0 < total h + w.length := by unfold total; positivity
      have he (a : List Bool) : laplace.p a = 1 - misses a / total a := by
        linarith [next_error a]
      have ht (a : List Bool) : total (h ++ a) = total h + a.length := by
        simp [total]; ring
      have hm (a : List Bool) : misses (h ++ a) = misses h + a.count false := by
        simp [misses, List.count_append]; ring
      cases c <;> simp [weight,he,ht,hm,List.count_replicate] <;> field_simp <;>
        linarith [Nat.cast_nonneg (α := ℝ) (w.count false)]
    · cases c
      · exact (sub_pos.mpr (laplace_full _).2).le
      · exact (laplace_full _).1.le


def risk (b : ℝ) (m j : ℕ) : ℝ := b / (b*m+j)

theorem risk_bounds {b : ℝ} {m : ℕ} (hb : 0 < b) (hm : 2 ≤ m) (j : ℕ) :
    0 < risk b m j ∧ risk b m j ≤ 1/(m:ℝ) := by
  have hp : 0 < (m:ℝ) := by exact_mod_cast (show 0 < m by omega)
  unfold risk
  constructor
  · positivity
  · field_simp
    linarith [Nat.cast_nonneg (α := ℝ) j]

/-- The total deficit along the all-success branch. -/
theorem branch_deficit {b : ℝ} {m : ℕ} (hb : 0 < b) (hm : 2 ≤ m) :
    1/(4*(b+1)) ≤ 1 - Certainty.load (range m) (risk b m) ∧
    1 - Certainty.load (range m) (risk b m) ≤ 1/(2*b) := by
  have hm' : (2:ℝ) ≤ m := by exact_mod_cast hm
  have hp : 0 < (m:ℝ) := by linarith
  have hsum : (∑ j ∈ range m, (j:ℝ))*2 = (m:ℝ)*(m-1) := by
    have he := congrArg (fun z : ℕ => (z:ℝ)) (sum_range_id_mul_two m)
    simpa [Nat.cast_sub (show 1 ≤ m by omega)] using he
  have he : 1 - Certainty.load (range m) (risk b m) =
      ∑ j ∈ range m, (j:ℝ) / (m*(b*m+j)) := by
    have he' : (1:ℝ) = ∑ _ ∈ range m, 1/(m:ℝ) := by simp [hp.ne']
    rw [he', Certainty.load, ← sum_sub_distrib]
    exact sum_congr rfl fun j _ => by unfold risk; field_simp; ring
  rw [he]
  constructor
  · refine le_trans (b := ∑ j ∈ range m, (j:ℝ) / (m*(b*m+m))) ?_ ?_
    · rw [← sum_div]
      field_simp
      nlinarith [mul_nonneg (show 0 ≤ (m:ℝ)-2 by linarith) hp.le]
    · refine sum_le_sum fun j hj => div_le_div_of_nonneg_left (by positivity) (by positivity) ?_
      gcongr
      exact_mod_cast (mem_range.mp hj).le
  · refine le_trans (b := ∑ j ∈ range m, (j:ℝ) / (m*(b*m))) ?_ ?_
    · exact sum_le_sum fun j _ => div_le_div_of_nonneg_left (by positivity) (by positivity)
        (by gcongr; exact le_add_of_nonneg_right (by positivity))
    · rw [← sum_div]
      field_simp
      nlinarith

theorem band {b : ℝ} {m : ℕ} (hb : 0 < b) (hm : 2 ≤ m) :
    exp (-1)/(4*(b+1)) - 1/m ≤ block b m - exp (-1) ∧
    block b m - exp (-1) ≤ 1/(2*b) := by
  let L := Certainty.load (range m) (risk b m)
  have hn : (2:ℝ) ≤ m := by exact_mod_cast hm
  have hp : 0 < (m:ℝ) := by linarith
  have hr (j : ℕ) := risk_bounds hb hm j
  have hv (j : ℕ) : risk b m j ∈ Set.Icc (0:ℝ) 1 :=
    ⟨(hr j).1.le, (hr j).2.trans ((div_le_one hp).mpr (by linarith))⟩
  have ht := Certainty.product_bounds (range m) (risk b m) hv
  have hu : (∑ j ∈ range m, risk b m j ^ 2) ≤ 1/(m:ℝ) := by
    refine le_trans (b := ∑ _ ∈ range m, (1/(m:ℝ))^2) ?_ ?_
    · exact sum_le_sum fun j _ => pow_le_pow_left₀ (hr j).1.le (hr j).2 _
    · rw [sum_const, card_range, nsmul_eq_mul]; field_simp; exact le_rfl
  have hz : 0 ≤ L := sum_nonneg (fun i _ => (hr i).1.le)
  have hh := branch_deficit hb hm
  change 1/(4*(b+1)) ≤ 1-L ∧ 1-L ≤ 1/(2*b) at hh
  change 0 ≤ block b m ∧ block b m ≤ exp (-L) ∧ exp (-L) - block b m ≤ _ at ht
  have e : exp (-1) * exp (1-L) = exp (-L) := by rw [← exp_add]; congr 1; ring
  have lo := mul_le_mul_of_nonneg_left (add_one_le_exp (1-L)) (exp_pos (-1)).le
  rw [e] at lo
  have hi := mul_le_mul_of_nonneg_left (add_one_le_exp (L-1)) (exp_pos (-L)).le
  rw [← exp_add, show -L+(L-1) = -1 by ring] at hi
  constructor
  · have ha := mul_le_mul_of_nonneg_left hh.1 (exp_pos (-1)).le
    rw [← mul_div_assoc, mul_one] at ha
    linarith [ht.2.2.trans hu]
  · have hd := mul_le_mul_of_nonneg_right (exp_le_one_iff.mpr (neg_nonpos.mpr hz))
      ((by positivity : 0 ≤ 1/(4*(b+1))).trans hh.1)
    linarith [ht.2.1,hh.2]


/-- A converse for the shared-parameter rule. No interchange of the two limits. -/
theorem recovery_iff (b : ℕ → ℝ) (m : ℕ → ℕ) (hb : ∀ n, 0 < b n)
    (hm : Tendsto m atTop atTop) :
    Tendsto (fun n => block (b n) (m n)) atTop (𝓝 (exp (-1))) ↔
      Tendsto b atTop atTop := by
  have hn := (tendsto_natCast_atTop_atTop (R := ℝ)).comp hm
  have he := hm.eventually (eventually_ge_atTop 2)
  have hr : Tendsto (fun n => 1 / (m n:ℝ)) atTop (𝓝 0) := hn.const_div_atTop 1
  constructor
  · intro h
    have hh := (h.sub_const (exp (-1))).add hr
    rw [sub_self, zero_add] at hh
    apply tendsto_atTop.mpr
    intro x
    let y := max 1 x
    have hy : 0 < y := lt_of_lt_of_le zero_lt_one (le_max_left _ _)
    have ht : 0 < exp (-1)/(4*(y+1)) := by positivity
    filter_upwards [he,hh.eventually (gt_mem_nhds ht)] with i hi hc
    by_contra! hf
    have hs := (band (hb i) hi).1
    have hw : exp (-1)/(4*(y+1)) ≤ exp (-1)/(4*(b i+1)) :=
      div_le_div_of_nonneg_left (exp_pos _).le (by have := hb i; positivity)
        (by have := hf.le.trans (le_max_right (1:ℝ) x); unfold y; linarith)
    change block (b i) (m i) - exp (-1) + 1 / (m i:ℝ) < _ at hc
    linarith
  · intro ht
    have lo := (tendsto_const_nhds (x := exp (-1))).sub hr
    have hu := (tendsto_const_nhds (x := exp (-1))).add (ht.const_div_atTop (1/2))
    rw [sub_zero] at lo
    rw [add_zero] at hu
    apply tendsto_of_tendsto_of_tendsto_of_le_of_le' lo hu
    · filter_upwards [he] with i hi
      have h₀ := hb i
      have := (band h₀ hi).1
      linarith [show 0 < exp (-1)/(4*(b i+1)) by positivity]
    · filter_upwards [he] with i hi
      rw [div_div]
      linarith [(band (hb i) hi).2]

def rise (a : ℝ) (n : ℕ) := ∏ j ∈ range n, (a+j)

theorem rise_add (a : ℝ) (n m : ℕ) :
    rise a (n+m) = rise a n * rise (a+n) m := by
  induction m with
  | zero => simp [rise]
  | succ m ih =>
    have e (x : ℝ) (i : ℕ) : rise x (i+1) = rise x i * (x+i) := prod_range_succ _ _
    rw [← Nat.add_assoc, e, ih, e (a+n), Nat.cast_add]
    ring

theorem swap (b m : ℕ) (hb : 1 ≤ b) (hm : 2 ≤ m) :
    block b m = ∏ j ∈ range b, (((b:ℝ)*m-b+j) / ((b:ℝ)*m-b+m+j)) := by
  let a := (b:ℝ)*m-b
  have hp : 0 < a := by
    unfold a
    nlinarith [show 1 ≤ (b:ℝ) by exact_mod_cast hb, show 2 ≤ (m:ℝ) by exact_mod_cast hm]
  have hi (j : ℕ) : (1 - (b:ℝ)/(b*m+j)) = (a+j)/(a+b+j) := by
    rw [show (b:ℝ)*m+j = a+b+j by unfold a;ring]
    field_simp
    ring
  unfold block
  simp_rw [hi]
  rw [prod_div_distrib, prod_div_distrib]
  change rise a m / rise (a+b) m = rise a b / rise (a+m) b
  have ht (x : ℝ) (n : ℕ) (hx : 0 < x) : 0 < rise x n := prod_pos (fun _ _ => by positivity)
  rw [div_eq_div_iff (ht _ _ (by positivity)).ne' (ht _ _ (by positivity)).ne',
    ← rise_add, ← rise_add, Nat.add_comm]

theorem fixed_shape (b : ℕ) (hb : 1 ≤ b) :
    Tendsto (fun m => block b m) atTop (𝓝 (((b:ℝ)/(b+1))^b)) := by
  have hn : Tendsto (fun m : ℕ => (m:ℝ)) atTop atTop := tendsto_natCast_atTop_atTop
  have hj (j : ℕ) : Tendsto (fun m : ℕ => ((b:ℝ)*m-b+j)/(b*m-b+m+j))
      atTop (𝓝 ((b:ℝ)/(b+1))) := by
    have h := hn.const_div_atTop ((j:ℝ)-b)
    have hq := ((tendsto_const_nhds (x := (b:ℝ))).add h).div
      ((tendsto_const_nhds (x := (b:ℝ)+1)).add h) (by simp; positivity)
    rw [add_zero,add_zero] at hq
    refine hq.congr' ?_
    filter_upwards [hn.eventually (eventually_gt_atTop 0)] with m hm
    simp only [Pi.div_apply]
    rw [show (b:ℝ)+(j-b)/m = (b*m-b+j)/m by field_simp; ring,
        show (b:ℝ)+1+(j-b)/m = (b*m-b+m+j)/m by field_simp; ring,
        div_div_div_cancel_right₀ hm.ne']
  have hh (k : ℕ) : Tendsto (fun m : ℕ => ∏ j ∈ range k,
      ((b:ℝ)*m-b+j)/(b*m-b+m+j)) atTop (𝓝 (((b:ℝ)/(b+1))^k)) := by
    induction k with
    | zero => simp
    | succ k ih => simpa only [prod_range_succ,pow_succ] using ih.mul (hj k)
  exact (hh b).congr' (by filter_upwards [eventually_ge_atTop 2] with m hm using (swap b m hb hm).symm)


open MeasureTheory Set

/-- The same deterministic bijection tick works for each law. Only the readout changes. -/
def mass (q : Rule) (w : List Bool) :=
  volume.real {r : ℝ | r ∈ Set.Ico 0 1 ∧ record tick (observe q) w.length (r,0) = w}

theorem factor (q : Rule) (u v w : List Bool) :
    chance q u (v ++ w) = chance q u v * chance q (u ++ v) w := by
  induction v generalizing u with
  | nil => simp [chance]
  | cons a v ih => simp only [List.cons_append, chance, ih, List.append_assoc, List.nil_append, mul_assoc]

theorem conditional (q : Rule) (hq : Full q) (h w : List Bool) :
    mass q (h ++ w) / mass q h = chance q h w := by
  have he (v : List Bool) : mass q v = chance q [] v := (reversible_realization q v).2
  rw [he,he, factor,List.nil_append,mul_div_cancel_left₀ _ (positive _ hq [] h).ne']

def best (h : List Bool) (m : ℕ) :=
  mass laplace (h ++ List.replicate m true) / mass laplace h

/-- A sharp bound on success for every observed prefix at one expected error. -/
theorem deterministic_bound (h w : List Bool) (m : ℕ) (hm : 2 ≤ m)
    (hc : Calibrated h m) (hw : w.length = m) :
    mass laplace (h ++ w) / mass laplace h ≤ best h m ∧
    best h m = block (misses h) m := by
  unfold best
  rw [conditional _ laplace_full, conditional _ laplace_full]
  have h₀ : 0 < misses h := by unfold misses; positivity
  have ht : 2 * misses h ≤ total h := by
    rw [hc,mul_comm]; gcongr; exact_mod_cast hm
  exact ⟨by simpa [hw] using most_likely h w ht,joint h m hc⟩

theorem deterministic_iff (h : ℕ → List Bool) (m : ℕ → ℕ)
    (hm : Tendsto m atTop atTop) (hc : ∀ n, Calibrated (h n) (m n)) :
    Tendsto (fun n => best (h n) (m n)) atTop (𝓝 (exp (-1))) ↔
      Tendsto (fun n => misses (h n)) atTop atTop := by
  have he (n : ℕ) : best (h n) (m n) = block (misses (h n)) (m n) := by
    rw [best,conditional _ laplace_full,joint _ _ (hc n)]
  simp_rw [he]
  exact recovery_iff _ m (fun n => by unfold misses; positivity) hm

/-- No finite observation forces even the next bit in the clock realization. -/
theorem still_open (h : List Bool) (b : Bool) :
    0 < mass laplace (h ++ [b]) ∧ 0 < mass laplace (h ++ [!b]) := by
  have h₀ (w : List Bool) : 0 < mass laplace w := by
    change 0 < volume.real _
    rw [(reversible_realization laplace w).2]
    exact positive laplace laplace_full [] w
  exact ⟨h₀ _,h₀ _⟩

/-- At a fixed observed prefix, even the best whole-word probability goes to zero. -/
theorem fixed_history (h : List Bool) (w : ℕ → List Bool) (hw : ∀ k, (w k).length = k) :
    Tendsto (fun k => mass laplace (h ++ w k) / mass laplace h) atTop (𝓝 0) := by
  have hn : Tendsto (fun k : ℕ => (h.length:ℝ) + k + 1) atTop atTop :=
    tendsto_atTop_mono (fun k => by linarith [Nat.cast_nonneg (α := ℝ) h.length])
      tendsto_natCast_atTop_atTop
  apply tendsto_of_tendsto_of_tendsto_of_le_of_le tendsto_const_nhds (hn.const_div_atTop (h.length+1))
  · intro k
    dsimp only
    rw [conditional _ laplace_full]
    exact (positive laplace laplace_full _ _).le
  · intro k
    dsimp only
    rw [conditional _ laplace_full]
    simpa [hw] using word_bound h (w k)

def independent (m : ℕ) (hm : 2 ≤ m) : Rule where
  p _ := 1-1/(m:ℝ)
  bounds _ := by
    have ht : 2 ≤ (m:ℝ) := by exact_mod_cast hm
    constructor
    · exact sub_nonneg.mpr ((div_le_one (by linarith)).mpr (by linarith))
    · exact sub_le_self _ (by positivity)

theorem independent_clock (m : ℕ) (hm : 2 ≤ m) :
    mass (independent m hm) (List.replicate m true) = Certainty.window m 0 := by
  have he (k : ℕ) : chance (independent m hm) [] (List.replicate k true) = (1 - 1/(m:ℝ))^k := by
    induction k with
    | zero => simp [chance]
    | succ k ih =>
      rw [List.replicate_succ', Histories.extend, ih, pow_succ]
      rfl
  have he' (u : List Bool) : mass (independent m hm) u = chance (independent m hm) [] u :=
    (reversible_realization (independent m hm) u).2
  rw [he',he]
  simp [Certainty.window]

theorem streak (n : ℕ) :
    best (List.replicate n true) (n+2) = ((n:ℝ)+1)/(2*n+3) := by
  have he (k : ℕ) : mass laplace (List.replicate k true) = 1/((k:ℝ)+1) :=
    ((reversible_realization laplace (List.replicate k true)).2).trans (sharp_word k)
  rw [best, ← List.replicate_add, he, he]
  push_cast
  field_simp
  ring

theorem contrast :
    Tendsto (fun n : ℕ => best (List.replicate n true) (n+2)) atTop (𝓝 (1/2)) ∧
    Tendsto (fun m : ℕ => Certainty.window m 0) atTop (𝓝 (exp (-1))) ∧
    exp (-1) < 1/2 := by
  refine ⟨?_,by simpa [Certainty.gumbel] using Certainty.window_limit 0,?_⟩
  · have hn : Tendsto (fun n : ℕ => 4*(n:ℝ)+6) atTop atTop :=
      tendsto_atTop_mono (fun n => by linarith [Nat.cast_nonneg (α := ℝ) n])
        tendsto_natCast_atTop_atTop
    have h := (tendsto_const_nhds (x := (1/2:ℝ))).sub (hn.const_div_atTop 1)
    rw [sub_zero] at h
    refine h.congr' (Eventually.of_forall fun n => ?_)
    dsimp only
    rw [streak]
    field_simp
    ring
  · rw [exp_neg,← one_div]
    exact one_div_lt_one_div_of_lt (by norm_num) (by linarith [add_one_lt_exp (one_ne_zero : (1:ℝ) ≠ 0)])


/-- Sum of off-diagonal covariances for an exchangeable block, computed
from the first two outcomes. Each ordered pair contributes the same amount. -/
def pairExcess (h : List Bool) (m : ℕ) :=
  (m:ℝ)*(m-1)*(chance laplace h [false,false] - (1/(m:ℝ))^2)

theorem pair_formula {h : List Bool} {m : ℕ} (hm : 2 ≤ m) (hc : Calibrated h m) :
    pairExcess h m = ((m:ℝ)-1)^2/(m*(misses h*m+1)) := by
  have hb : 0 < misses h := by unfold misses; positivity
  have hn : 0 < (m:ℝ) := by exact_mod_cast (show 0 < m by omega)
  have he : chance laplace h [false,false] =
      (misses h / total h)*((misses h+1)/(total h+1)) := by
    simp only [chance,weight,Bool.false_eq_true, ↓reduceIte, next_error, mul_one]
    have h₁ : misses (h ++ [false]) = misses h + 1 := by simp [misses,List.count_append]
    have h₂ : total (h ++ [false]) = total h + 1 := by simp [total]; ring
    rw [h₁,h₂]
  rw [pairExcess,he,hc]
  field_simp
  ring

theorem pair_bounds {h : List Bool} {m : ℕ} (hm : 2 ≤ m) (hc : Calibrated h m) :
    1/(4*(misses h+1)) ≤ pairExcess h m ∧ pairExcess h m ≤ 1 / misses h := by
  have hb : 0 < misses h := by unfold misses; positivity
  have hn : (2:ℝ) ≤ m := by exact_mod_cast hm
  have hp : 0 < (m:ℝ) := by linarith
  rw [pair_formula hm hc]
  constructor
  · have hv : (m:ℝ)^2 ≤ 4*(m-1)^2 := by nlinarith
    have hw := mul_le_mul_of_nonneg_left hv (show 0 ≤ misses h + 1 by positivity)
    field_simp
    nlinarith
  · have hw := mul_le_mul_of_nonneg_left (show ((m:ℝ)-1)^2 ≤ m^2 by nlinarith) hb.le
    field_simp
    nlinarith

theorem pair_iff (h : ℕ → List Bool) (m : ℕ → ℕ)
    (hm : Tendsto m atTop atTop) (hc : ∀ n, Calibrated (h n) (m n)) :
    Tendsto (fun n => best (h n) (m n)) atTop (𝓝 (exp (-1))) ↔
    Tendsto (fun n => pairExcess (h n) (m n)) atTop (𝓝 0) := by
  rw [deterministic_iff h m hm hc]
  have he := hm.eventually (eventually_ge_atTop 2)
  constructor
  · intro ht
    apply tendsto_of_tendsto_of_tendsto_of_le_of_le' tendsto_const_nhds (ht.const_div_atTop 1)
    · filter_upwards [he] with i hi
      exact (by unfold misses; positivity : 0 ≤ 1/(4*(misses (h i)+1))).trans
        (pair_bounds hi (hc i)).1
    · filter_upwards [he] with i hi using (pair_bounds hi (hc i)).2
  · intro ht
    apply tendsto_atTop.mpr
    intro x
    let y := max 1 x
    have hy : 0 < y := lt_of_lt_of_le zero_lt_one (le_max_left _ _)
    have hw : 0 < 1/(4*(y+1)) := by positivity
    filter_upwards [he,ht.eventually (gt_mem_nhds hw)] with i hi hv
    by_contra! hf
    have hs : 1/(4*(y+1)) ≤ 1/(4*(misses (h i)+1)) :=
      div_le_div_of_nonneg_left zero_le_one (by unfold misses; positivity)
        (by have := hf.le.trans (le_max_right (1:ℝ) x); unfold y; linarith)
    exact not_lt.mpr (hs.trans (pair_bounds hi (hc i)).1) hv


set_option maxRecDepth 4096 in
/-- Two exact finite checks at m = 100. -/
theorem hundred :
    best (List.replicate 98 true) 100 = 99/199 ∧
    mass (independent 100 (by decide)) (List.replicate 100 true) = ((99:ℝ)/100)^100 ∧
    ((99:ℝ)/100)^100 < exp (-1) ∧ exp (-1) < 99/199 := by
  refine ⟨?_,?_,?_,?_⟩
  · convert streak 98 using 1
    norm_num
  · rw [independent_clock, Certainty.window, neg_zero, exp_zero]
    congr 1
    norm_num
  · have hh (n : ℕ) (hn : (1:ℝ) < n) : (1 - 1 / (n:ℝ))^n < exp (-1) :=
      sub_pos.mp (Certainty.binomial_error (by norm_num) hn).1
    have hl := hh 100 (by norm_num)
    rwa [show 1 - 1 / ((100 : ℕ):ℝ) = 99/100 by norm_num] at hl
  · have h := add_one_le_exp (1/2)
    have he : exp 1 = exp (1/2)^2 := by rw [sq,← exp_add]; norm_num
    rw [exp_neg, he, ← one_div, div_lt_div_iff₀ (by positivity) (by norm_num)]
    nlinarith


end
end LeanMath.Horizon
