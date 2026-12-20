import LeanMath.References

/-! Independent error models. Inputs are dimensionless. Probabilities of simultaneous
success are products by hypothesis. No independence of graph isolation events is used. -/
namespace LeanMath.Certainty
noncomputable section
open Filter Topology Real Finset

def slow (x : ℝ) := 1 - 1 / (1 + log (1+x))
def slope (x : ℝ) := 1 / ((1+x) * (1 + log (1+x))^2)

theorem slow_range {x : ℝ} (hx : 0 ≤ x) : 0 ≤ slow x ∧ slow x < 1 := by
  have h := log_nonneg (show 1 ≤ 1+x by linarith)
  unfold slow
  have hp : 0 < 1 + log (1+x) := by linarith
  exact ⟨sub_nonneg.mpr ((div_le_iff₀ hp).mpr (by linarith)), sub_lt_self _ (by positivity)⟩

theorem slow_derivative {x : ℝ} (hx : 0 ≤ x) : HasDerivAt slow (slope x) x := by
  have h := log_nonneg (show 1 ≤ 1+x by linarith)
  have hl := (((hasDerivAt_id' x).const_add 1).log (by change 1+x ≠ 0; positivity)).const_add 1
  have hp : 1 + log (1+x) ≠ 0 := by linarith
  convert ((hasDerivAt_const x (1:ℝ)).div hl hp).const_sub 1 using 1
  · rfl
  unfold slope
  field_simp
  ring

theorem diminishing {x y : ℝ} (hx : 0 ≤ x) (hxy : x < y) :
    0 < slope y ∧ slope y < slope x := by
  have h := log_nonneg (show 1 ≤ 1+x by linarith)
  have l := log_lt_log (show 0 < 1+x by linarith) (show 1+x < 1+y by linarith)
  have h' : 0 ≤ log (1+y) := by linarith
  have hy : 0 ≤ y := by linarith
  unfold slope
  exact ⟨by positivity, one_div_lt_one_div_of_lt (by positivity)
    (mul_lt_mul_of_pos_of_nonneg' (by linarith) (by gcongr) (by positivity) (by positivity))⟩

theorem slow_limit : Tendsto slow atTop (𝓝 1) := by
  have h : Tendsto (fun x : ℝ => 1+x) atTop atTop :=
    tendsto_atTop_mono (fun x => by change x ≤ 1+x; linarith) tendsto_id
  have hh := h.comp (tendsto_log_atTop.comp h)
  unfold slow
  simpa [Function.comp_def] using
    (tendsto_const_nhds (x := (1:ℝ))).sub (tendsto_const_nhds.div_atTop (a := (1:ℝ)) hh)

theorem slow_inverse {x ε : ℝ} (hx : 0 ≤ x) (he : 0 < ε) :
    1 - ε ≤ slow x ↔ exp (1/ε - 1) - 1 ≤ x := by
  have h := log_nonneg (show 1 ≤ 1+x by linarith)
  have hp : 0 < 1 + log (1+x) := by linarith
  rw [slow, sub_le_sub_iff_left, div_le_iff₀ hp,
    show exp (1/ε-1) - 1 ≤ x ↔ exp (1/ε-1) ≤ 1+x by constructor <;> intro <;> linarith,
    show ∀ a : ℝ, exp a ≤ 1+x ↔ a ≤ log (1+x) from fun a => by rw [← exp_le_exp (x := a) (y := log (1+x)), exp_log (by positivity)], sub_le_iff_le_add, div_le_iff₀ he]
  constructor <;> intro <;> linarith

/-- A literal finite contact with 1. The cutoff parameter b is free. -/
def contact (b x : ℝ) := 1 - (max (b - log (1+x)) 0 / b)^2

theorem contact_iff {b x : ℝ} (hb : 0 < b) (hx : 0 ≤ x) :
    contact b x = 1 ↔ exp b - 1 ≤ x := by
  have h : exp b - 1 ≤ x ↔ b ≤ log (1+x) := by
    rw [← exp_le_exp (x := b) (y := log (1+x)), exp_log (by positivity)]
    constructor <;> intro <;> linarith
  rw [h, contact, sub_eq_self, sq_eq_zero_iff, div_eq_zero_iff, or_iff_left hb.ne']
  exact ⟨fun h => by linarith [le_max_left (b - log (1+x)) 0],
    fun h => max_eq_right (by linarith)⟩

theorem contact_tangent {b : ℝ} (hb : 0 < b) :
    HasDerivAt (contact b) 0 (exp b - 1) := by
  let x := exp b - 1
  let f := fun z => (b - log (1+z)) / b
  have he : 1+x = exp b := by unfold x; ring
  have hz : f x = 0 := by simp [f, he]
  have hl := ((((hasDerivAt_id' x).const_add 1).log
    (by change 1+x ≠ 0; rw [he]; positivity)).const_sub b).div_const b
  have hd : DifferentiableAt ℝ f x := hl.differentiableAt
  have hs : HasDerivAt (fun z => f z ^ 2) 0 x := by
    simpa [hz] using hd.hasDerivAt.fun_pow 2
  have hc : contact b x = 1 := (contact_iff hb (by unfold x; linarith [one_le_exp hb.le])).mpr le_rfl
  rw [hasDerivAt_iff_tendsto_slope_zero]
  rw [hasDerivAt_iff_tendsto_slope_zero] at hs
  have hs' := hs.norm
  rw [norm_zero] at hs'
  refine squeeze_zero_norm ?_ hs'
  intro z
  change ‖z⁻¹ • (contact b (x+z) - contact b x)‖ ≤ _
  simp only [hc, hz, norm_smul]
  unfold contact
  simp only [sub_sub_cancel_left, norm_neg]
  apply mul_le_mul_of_nonneg_left _ (norm_nonneg _)
  unfold f
  rcases le_total (b-log (1+(x+z))) 0 with h|h
  · rw [max_eq_right h]; simp; positivity
  · rw [max_eq_left h]; simp

/- L is the expected number of errors. -/
variable {ι : Type}
def success (s : Finset ι) (p : ι → ℝ) := ∏ i ∈ s, (1 - p i)
def load (s : Finset ι) (p : ι → ℝ) := ∑ i ∈ s, p i

theorem single_error {x : ℝ} (hx : 0 ≤ x) (hu : x ≤ 1) :
    x^2 / 4 ≤ exp (-x) - (1-x) ∧ exp (-x) - (1-x) ≤ x^2 := by
  have h := add_one_le_exp (-x/2)
  have he : exp (-x) = exp (-x/2)^2 := by rw [sq, ← exp_add]; congr 1; ring
  constructor
  · rw [he]
    nlinarith [mul_self_le_mul_self (show 0 ≤ -x/2+1 by linarith) h]
  · have hl : exp (-x) * (x+1) ≤ 1 := by
      have a := mul_le_mul_of_nonneg_left (add_one_le_exp x) (exp_pos (-x)).le
      rwa [← exp_add, neg_add_cancel, exp_zero] at a
    nlinarith [mul_nonneg hx (sq_nonneg x)]

theorem product_bounds (s : Finset ι) (p : ι → ℝ) (hp : ∀ i, p i ∈ Set.Icc (0:ℝ) 1) :
    0 ≤ success s p ∧ success s p ≤ exp (-load s p) ∧
      exp (-load s p) - success s p ≤ ∑ i ∈ s, p i ^ 2 := by
  classical
  induction s using Finset.induction_on with
  | empty => simp [success, load]
  | @insert a s ha ih =>
    have ha0 := (hp a).1
    have ha1 := (hp a).2
    have ht : exp (-load s p) ≤ 1 :=
      exp_le_one_iff.mpr (neg_nonpos.mpr (sum_nonneg fun i _ => (hp i).1))
    have hw := single_error ha0 ha1
    rw [show success (insert a s) p = (1-p a)*success s p from prod_insert ha,
      show load (insert a s) p = p a + load s p from sum_insert ha,
      neg_add, exp_add, sum_insert ha]
    refine ⟨mul_nonneg (by linarith) ih.1,
      mul_le_mul (by linarith [sq_nonneg (p a)]) ih.2.1 ih.1 (exp_pos _).le, ?_⟩
    have e := mul_le_mul_of_nonneg_right hw.2 (exp_pos (-load s p)).le
    nlinarith [ih.2.2, mul_nonneg ha0 (sub_nonneg.mpr ih.2.1),
      mul_le_mul_of_nonneg_left ht (sq_nonneg (p a))]


/-- The largest marginal controls the distance from the Poisson value
from both sides. The lower bound works for any chosen index. -/
theorem defect (s : Finset ι) (p : ι → ℝ) (hp : ∀ i, p i ∈ Set.Icc (0:ℝ) 1)
    (a : ι) (ha : a ∈ s) (hm : ∀ i ∈ s, p i ≤ p a) :
    exp (-load s p) * (p a)^2 / 4 ≤ exp (-load s p) - success s p ∧
    exp (-load s p) - success s p ≤ p a * load s p := by
  classical
  refine ⟨?_, (product_bounds s p hp).2.2.trans ?_⟩
  · let t := s.erase a
    have hi : a ∉ t := notMem_erase _ _
    have hs : s = insert a t := (insert_erase ha).symm
    have hw := (single_error (hp a).1 (hp a).2).1
    have hq := (product_bounds t p hp).2.1
    have hr := mul_le_mul_of_nonneg_left hq (sub_nonneg.mpr (hp a).2)
    rw [hs, show success (insert a t) p = (1-p a)*success t p from prod_insert hi,
      show load (insert a t) p = p a + load t p from sum_insert hi, neg_add, exp_add]
    have h₁ := mul_le_mul_of_nonneg_right hw (exp_pos (-load t p)).le
    have h₂ := mul_le_mul_of_nonneg_right (exp_le_one_iff.mpr (neg_nonpos.mpr (hp a).1))
      (show 0 ≤ exp (-load t p) * (p a)^2 by positivity)
    linarith
  · unfold load
    rw [mul_sum]
    exact sum_le_sum fun i hi => by rw [sq]; exact mul_le_mul_of_nonneg_right (hm i hi) (hp i).1

theorem diffuse_iff (s : ℕ → Finset ι) (p : ℕ → ι → ℝ) (a : ℕ → ι)
    (hp : ∀ n i, p n i ∈ Set.Icc (0:ℝ) 1) (ha : ∀ n, a n ∈ s n)
    (hm : ∀ n i, i ∈ s n → p n i ≤ p n (a n)) (hl : ∀ n, load (s n) (p n) = 1) :
    Tendsto (fun n => success (s n) (p n)) atTop (𝓝 (exp (-1))) ↔
    Tendsto (fun n => p n (a n)) atTop (𝓝 0) := by
  have h (n : ℕ) := defect (s n) (p n) (hp n) _ (ha n) (hm n)
  simp_rw [hl, mul_one] at h
  constructor
  · intro ht
    have hd := (tendsto_const_nhds (x := exp (-1))).sub ht
    have hs := ((hd.const_mul 4).div_const (exp (-1))).sqrt
    rw [sub_self, mul_zero, zero_div, Real.sqrt_zero] at hs
    apply tendsto_of_tendsto_of_tendsto_of_le_of_le tendsto_const_nhds hs (fun n => (hp n _).1)
    intro n
    exact le_sqrt_of_sq_le ((le_div_iff₀ (exp_pos _)).mpr (by linarith [(h n).1]))
  · intro ht
    have lo := (tendsto_const_nhds (x := exp (-1))).sub ht
    rw [sub_zero] at lo
    exact tendsto_of_tendsto_of_tendsto_of_le_of_le lo tendsto_const_nhds
      (fun n => by linarith [(h n).2]) (fun n => by
        have ht' := (product_bounds (s n) (p n) (hp n)).2.1
        rwa [hl] at ht')

/-- Independence plus an exact total error intensity λ. -/
theorem binomial_error {n : ℕ} {r : ℝ} (hr : 0 < r) (hn : r < n) :
    0 < exp (-r) - (1-r/n)^n ∧ exp (-r) - (1-r/n)^n ≤ r^2/n := by
  have h : (0:ℝ) < n := hr.trans hn
  have hu : r/n < 1 := (div_lt_one h).mpr hn
  have hh := product_bounds (range n) (fun _ => r/(n:ℝ))
    (fun _ => ⟨by positivity, hu.le⟩)
  have he : (n:ℝ)*(r/n) = r := by field_simp
  simp [success, load, he] at hh
  constructor
  · have hs := pow_lt_pow_left₀ (add_one_lt_exp (show -(r/n) ≠ 0 by
      exact neg_ne_zero.mpr (by positivity))) (by linarith) (show n ≠ 0 by exact_mod_cast h.ne')
    rw [← exp_natCast_mul, mul_neg, he, neg_add_eq_sub] at hs
    exact sub_pos.mpr hs
  · have e : (n:ℝ)*(r/n)^2 = r^2/n := by field_simp
    linarith [hh.2.2]

def window (n : ℕ) (c : ℝ) := (1 - exp (-c)/n)^n
def gumbel (c : ℝ) := exp (-exp (-c))
theorem window_limit (c : ℝ) : Tendsto (fun n => window n c) atTop (𝓝 (gumbel c)) := by
  have hb : Tendsto (fun n : ℕ => exp (-c)^2 / n) atTop (𝓝 0) :=
    tendsto_const_nhds.div_atTop tendsto_natCast_atTop_atTop
  have lo := (tendsto_const_nhds (x := gumbel c)).sub hb
  rw [sub_zero] at lo
  have he : ∀ᶠ n : ℕ in atTop, exp (-c) < n :=
    tendsto_natCast_atTop_atTop.eventually (eventually_gt_atTop _)
  apply tendsto_of_tendsto_of_tendsto_of_le_of_le' lo tendsto_const_nhds
  · filter_upwards [he] with n hn
    unfold window gumbel
    linarith [(binomial_error (exp_pos _) hn).2]
  · filter_upwards [he] with n hn
    exact (sub_pos.mp (binomial_error (exp_pos _) hn).1).le

theorem center : gumbel 0 = (exp 1)⁻¹ := by simp [gumbel, exp_neg]


/- Here the information coordinate rescales every error by exp(-c). -/
def err (w : ι → ℝ) (c : ℝ) (i : ι) := w i * exp (-c)
def allRight (s : Finset ι) (w : ι → ℝ) (c : ℝ) := success s (err w c)
def odds (s : Finset ι) (p : ι → ℝ) := ∑ i ∈ s, p i / (1 - p i)
def dispersion (s : Finset ι) (p : ι → ℝ) :=
  ∑ i ∈ s, p i * (1/(1-p i) - odds s p)^2

theorem error_rate (w : ι → ℝ) (c : ℝ) (i : ι) :
    HasDerivAt (fun u => err w u i) (-err w c i) c := by
  convert ((hasDerivAt_id' c).neg.exp.const_mul (w i)) using 1
  · rfl
  · change -err w c i = w i * (exp (-c) * -1)
    unfold err; ring

theorem first (s : Finset ι) (w : ι → ℝ) (c : ℝ)
    (h : ∀ i ∈ s, err w c i ≠ 1) :
    HasDerivAt (allRight s w) (allRight s w c * odds s (err w c)) c := by
  classical
  induction s using Finset.induction_on with
  | empty =>
    have he : allRight (∅ : Finset ι) w = fun _ => 1 := by funext; simp [allRight, success]
    rw [he]
    simpa [odds] using hasDerivAt_const c (1:ℝ)
  | @insert a s ha ih =>
    have hi := sub_ne_zero.mpr (Ne.symm (h a (mem_insert_self _ _)))
    have hd := ((error_rate w c a).const_sub 1).mul (ih (fun i hi => h i (mem_insert_of_mem hi)))
    have eq : allRight (insert a s) w = fun u => (1-err w u a) * allRight s w u :=
      funext fun _ => prod_insert ha
    rw [eq, odds, sum_insert ha]
    convert hd using 1
    unfold odds
    field_simp

theorem second (s : Finset ι) (w : ι → ℝ) (c : ℝ)
    (h : ∀ i ∈ s, err w c i ≠ 1) :
    deriv (deriv (allRight s w)) c =
      allRight s w c * (odds s (err w c)^2 - ∑ i ∈ s, err w c i / (1-err w c i)^2) := by
  have hd : deriv (allRight s w) =ᶠ[𝓝 c] fun t => allRight s w t * odds s (err w t) := by
    have hu : ∀ᶠ t in 𝓝 c, ∀ i ∈ s, err w t i ≠ 1 := by
      rw [s.eventually_all]
      exact fun i hi => (error_rate w c i).continuousAt.eventually_ne (h i hi)
    filter_upwards [hu] with t ht using (first s w t ht).deriv
  have each (i : ι) (hi : i ∈ s) :
      HasDerivAt (fun t => err w t i / (1-err w t i))
        (-(err w c i / (1-err w c i)^2)) c := by
    have he := error_rate w c i
    convert he.div (he.const_sub 1) (sub_ne_zero.mpr (Ne.symm (h i hi))) using 1
    ring
  have ho : HasDerivAt (fun t => odds s (err w t)) (∑ i ∈ s, -(err w c i / (1-err w c i)^2)) c :=
    HasDerivAt.fun_sum (A := fun i t => err w t i / (1-err w t i)) each
  rw [hd.deriv_eq, ((first s w c h).fun_mul ho).deriv, sum_neg_distrib]
  ring

/-- At unit load this is minus the weighted variance of the odds times success.
Away from unit load the same identity separates the two contributions. -/
theorem curvature (s : Finset ι) (w : ι → ℝ) (c : ℝ)
    (h : ∀ i ∈ s, err w c i ≠ 1) :
    deriv (deriv (allRight s w)) c =
      allRight s w c * ((load s (err w c)-1) * odds s (err w c)^2 - dispersion s (err w c)) := by
  rw [second s w c h]
  let p := err w c
  let R := odds s p
  have he (i : ι) : p i * (1/(1-p i)-R)^2 =
      p i / (1-p i)^2 - 2*R*(p i/(1-p i)) + p i * R^2 := by
    simp only [div_eq_mul_inv, ← inv_pow]
    ring
  change _ * (R^2 - ∑ i ∈ s, p i / (1-p i)^2) =
    _ * ((load s p-1) * R^2 - ∑ i ∈ s, p i * (1/(1-p i)-R)^2)
  simp only [he, sum_add_distrib, sum_sub_distrib, ← mul_sum, ← sum_mul]
  change _ * (R^2 - _) = _ * ((load s p-1)*R^2 - (_ - 2*R*R + load s p*R^2))
  ring

theorem flat_iff (s : Finset ι) (w : ι → ℝ) (c : ℝ)
    (h : ∀ i ∈ s, err w c i ∈ Set.Ioo (0:ℝ) 1) (hl : load s (err w c) = 1) :
    deriv (deriv (allRight s w)) c = 0 ↔
      ∀ i ∈ s, 1/(1-err w c i) = odds s (err w c) := by
  have hs : 0 < allRight s w c := prod_pos (fun i hi => sub_pos.mpr (h i hi).2)
  rw [curvature s w c (fun i hi => (h i hi).2.ne), hl, sub_self, zero_mul, zero_sub,
    mul_eq_zero, or_iff_right hs.ne', neg_eq_zero, dispersion,
    sum_eq_zero_iff_of_nonneg (fun i hi => mul_nonneg (h i hi).1.le (sq_nonneg _))]
  exact forall_congr' fun i => forall_congr' fun hi => by
    rw [mul_eq_zero, or_iff_right (h i hi).1.ne', sq_eq_zero_iff, sub_eq_zero]

theorem example_bend :
    load univ (err (fun i : Bool => if i then 1/4 else 3/4) 0) = 1 ∧
    deriv (deriv (allRight univ (fun i : Bool => if i then 1/4 else 3/4))) 0 = -1/4 := by
  rw [curvature]
  · norm_num [allRight, success, dispersion, load, odds, err]
  · intro i _
    cases i <;> norm_num [err]

theorem symmetric_curvature (n : ℕ) (c : ℝ) (h : exp (-c) < n) :
    deriv (deriv (window n)) c =
      window n c * exp (-c) * (exp (-c) - 1) / (1-exp (-c)/n)^2 := by
  have hn : (0:ℝ) < n := (exp_pos _).trans h
  let w : ℕ → ℝ := fun _ => 1/(n:ℝ)
  have he (u : ℝ) (i : ℕ) : err w u i = exp (-u)/n := by unfold err w; ring
  have hh : window n = allRight (range n) w := by
    funext u
    simp [window, allRight, success, he]
  rw [hh, second _ _ _ (fun i _ => by rw [he]; exact ((div_lt_one hn).mpr h).ne)]
  simp only [odds, he, sum_const, card_range, nsmul_eq_mul]
  have hf : 1 - exp (-c)/n ≠ 0 := sub_ne_zero.mpr ((div_lt_one hn).mpr h).ne'
  field_simp


/-- One fair binary sign. With probability 1/(1+log(1+x)) it is still
hidden and guessed. x is the nonnegative budget in fixed cost units. -/
def mistake (x : ℝ) := 1 / (2 * (1 + log (1+x)))
def budget (n : ℕ) (c : ℝ) := exp ((n:ℝ) * exp c / 2 - 1) - 1

theorem calibration {n : ℕ} (hn : 0 < n) (c : ℝ) :
    mistake (budget n c) = exp (-c) / n := by
  unfold mistake budget
  rw [add_sub_cancel, log_exp, add_sub_cancel, exp_neg]
  field_simp

theorem critical {n : ℕ} {x : ℝ} (hx : 0 ≤ x) :
    (n:ℝ) * mistake x = 1 ↔ x = exp ((n:ℝ)/2 - 1) - 1 := by
  have hl := log_nonneg (show 1 ≤ 1+x by linarith)
  have he : x = exp ((n:ℝ)/2-1) - 1 ↔ log (1+x) = (n:ℝ)/2-1 := by
    rw [← exp_eq_exp (x := log _) (y := _), exp_log (by positivity)]
    constructor <;> intro <;> linarith
  rw [he, mistake, ← mul_div_assoc, div_eq_iff (by positivity)]
  constructor <;> intro <;> linarith

theorem at_break {n : ℕ} (hn : 2 ≤ n) :
    0 ≤ budget n 0 ∧
    (1 - mistake (budget n 0))^n < (exp 1)⁻¹ ∧
    (exp 1)⁻¹ - (1 - mistake (budget n 0))^n ≤ 1/(n:ℝ) := by
  have h : (2:ℝ) ≤ n := by exact_mod_cast hn
  rw [calibration (by omega), neg_zero, exp_zero, ← exp_neg]
  have hb := binomial_error (r := 1) (n := n) (by norm_num) (by linarith)
  refine ⟨sub_nonneg.mpr (one_le_exp (by rw [exp_zero]; linarith)), sub_pos.mp hb.1, ?_⟩
  simpa using hb.2

theorem limiting_slope (c : ℝ) :
    HasDerivAt gumbel (exp (-c) * gumbel c) c := by
  convert (hasDerivAt_id' c).neg.exp.neg.exp using 1
  · rfl
  · simp [gumbel, mul_comm]


/-- Exact two-component phase diagram. A and B are the relative errors at
the origin, not success probabilities. The abscissa must keep both errors < 1. -/
def pairChance (A B c : ℝ) := (1-A*exp (-c)) * (1-B*exp (-c))

theorem pair_curve (A B c : ℝ) :
    deriv (deriv (pairChance A B)) c =
      exp (-c)*(4*A*B*exp (-c)-(A+B)) := by
  have dh (x : ℝ) : HasDerivAt (fun t : ℝ => exp (-t)) (-exp (-x)) x := by
    simpa using (hasDerivAt_id' x).neg.exp
  have hf : deriv (pairChance A B) =
      fun x => (A+B)*exp (-x) - 2*A*B*exp (-x)^2 := by
    funext x
    have he := (((dh x).const_mul A).const_sub 1).fun_mul (((dh x).const_mul B).const_sub 1)
    unfold pairChance
    rw [he.deriv]
    ring
  rw [hf, (((dh c).const_mul (A+B)).fun_sub (((dh c).fun_pow 2).const_mul (2*A*B))).deriv]
  norm_num
  ring

theorem pair_phase {A B : ℝ} (hb : 0 < B) (hab : B ≤ A) :
    (∃ c, A * exp (-c) < 1 ∧ deriv (deriv (pairChance A B)) c = 0) ↔ A < 3*B := by
  have ha := hb.trans_le hab
  constructor
  · rintro ⟨c,hu,hc⟩
    rw [pair_curve, mul_eq_zero, or_iff_right (exp_pos _).ne'] at hc
    linarith [mul_lt_mul_of_pos_left hu hb]
  · intro h
    refine ⟨-log ((A+B)/(4*A*B)), ?_⟩
    rw [pair_curve, neg_neg, exp_log (by positivity)]
    constructor
    · field_simp
      linarith
    · have eq : 4*A*B*((A+B)/(4*A*B)) = A+B := by field_simp
      rw [eq, sub_self, mul_zero]

theorem pair_peak {A B : ℝ} (ha : 0 < A) (hb : 0 < B) (c : ℝ)
    (hc : deriv (deriv (pairChance A B)) c = 0) :
    (A+B)*exp (-c) = 1 + (A-B)^2/(4*A*B) := by
  rw [pair_curve, mul_eq_zero, or_iff_right (exp_pos _).ne', sub_eq_zero] at hc
  have h : exp (-c) = (A+B)/(4*A*B) := (eq_div_iff (by positivity)).mpr (by linarith)
  rw [h]
  field_simp
  ring

/-- At the limiting center the maximum derivative is exactly 1/e. -/
theorem peak (c : ℝ) :
    deriv gumbel c ≤ (exp 1)⁻¹ ∧ (deriv gumbel c = (exp 1)⁻¹ ↔ c = 0) := by
  rw [(limiting_slope c).deriv, gumbel, ← exp_neg, ← exp_add, exp_le_exp,exp_eq_exp]
  have he := add_one_le_exp (-c)
  refine ⟨by linarith,?_⟩
  constructor
  · intro h
    by_contra hn
    linarith [add_one_lt_exp (neg_ne_zero.mpr hn)]
  · rintro rfl; simp

theorem contact_range {b x : ℝ} (hb : 0 < b) (hx : 0 ≤ x) :
    0 ≤ contact b x ∧ contact b x ≤ 1 := by
  have h := log_nonneg (show 1 ≤ 1+x by linarith)
  have hq : max (b-log (1+x)) 0 / b ≤ 1 :=
    (div_le_one hb).mpr (max_le (by linarith) hb.le)
  have hl : 0 ≤ max (b-log (1+x)) 0 / b := div_nonneg (le_max_right _ _) hb.le
  unfold contact
  constructor <;> nlinarith


end
end LeanMath.Certainty
