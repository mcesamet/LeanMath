import LeanMath.References

/-! Analytic part of the connectivity window. The input from the random graph
is the binomial moments of the isolate count. The no-other-components estimate
is separately named as an assumption, never an independence assertion. -/
namespace LeanMath.Isolation
noncomputable section
open Real Filter Topology Finset

def edge (c : ℝ) (n : ℕ) := (log n + c)/n
def scale (c : ℝ) (n : ℕ) := (n:ℝ) * (1 - edge c n)^n

theorem edge_small (c : ℝ) :
    Tendsto (edge c) atTop (𝓝 0) ∧
    Tendsto (fun n : ℕ => (n:ℝ) * (edge c n)^2) atTop (𝓝 0) := by
  have hn : Tendsto (fun n : ℕ => (n:ℝ)) atTop atTop := tendsto_natCast_atTop_atTop
  have hl (k : ℕ) : Tendsto (fun n : ℕ => (log (n:ℝ))^k/n) atTop (𝓝 0) := by
    simpa [Function.comp_def] using
      (tendsto_pow_log_div_mul_add_atTop 1 0 k one_ne_zero).comp hn
  constructor
  · unfold edge
    simpa [pow_one,add_div] using (hl 1).add (hn.const_div_atTop c)
  · have hh := ((hl 2).add ((hl 1).const_mul (2*c))).add (hn.const_div_atTop (c^2))
    simp only [mul_zero,add_zero] at hh
    refine hh.congr' ?_
    filter_upwards [hn.eventually (eventually_gt_atTop 0)] with n hn'
    unfold edge
    field_simp
    ring

theorem log_sandwich {p : ℝ} (h : p < 1) :
    -(p^2/(1-p)) ≤ log (1-p) + p ∧ log (1-p) + p ≤ 0 := by
  have hp := sub_pos.mpr h
  have hl := log_le_sub_one_of_pos (inv_pos.mpr hp)
  rw [log_inv] at hl
  have he : (1-p)⁻¹ - 1 = p + p^2/(1-p) := by field_simp; ring
  rw [he] at hl
  constructor <;> linarith [log_le_sub_one_of_pos hp]

theorem scale_limit (c : ℝ) : Tendsto (scale c) atTop (𝓝 (exp (-c))) := by
  obtain ⟨he,hq⟩ := edge_small c
  have hl := hq.div ((tendsto_const_nhds (x := (1:ℝ))).sub he) (by norm_num)
  rw [zero_div] at hl
  have h : Tendsto (fun n : ℕ => (n:ℝ) * (log (1-edge c n)+edge c n)) atTop (𝓝 0) := by
    have ht := hl.neg
    rw [neg_zero] at ht
    apply tendsto_of_tendsto_of_tendsto_of_le_of_le' ht tendsto_const_nhds
    · filter_upwards [he.eventually (gt_mem_nhds zero_lt_one)] with n hn
      have ha := mul_le_mul_of_nonneg_left (log_sandwich hn).1 (Nat.cast_nonneg (α := ℝ) n)
      rwa [mul_neg, ← mul_div_assoc] at ha
    · filter_upwards [he.eventually (gt_mem_nhds zero_lt_one)] with n hn
      exact mul_nonpos_of_nonneg_of_nonpos (by positivity) (log_sandwich hn).2
  have hg := (h.sub_const c).rexp
  rw [zero_sub] at hg
  refine hg.congr' ?_
  filter_upwards [he.eventually (gt_mem_nhds zero_lt_one), eventually_gt_atTop (0:ℕ)] with n ht hn
  have hn' : 0 < (n:ℝ) := by exact_mod_cast hn
  have ha : (n:ℝ)*edge c n = log n + c := by unfold edge; field_simp
  rw [mul_add, ha, show (n:ℝ)*log (1-edge c n)+(log n+c)-c =
      log n + n * log (1-edge c n) by ring, exp_add, exp_log hn', exp_natCast_mul,
      exp_log (sub_pos.mpr ht)]
  rfl

/-- The standard moment (n choose k) q^(kn-k(k+1)/2) rearranged for n ≥ k,
where q = 1-p. Only eventual equality for each k is needed. -/
def moment (c : ℝ) (n k : ℕ) :=
  (∏ j ∈ range k, (1 - (j:ℝ)/n)) * scale c n ^ k /
    ((1-edge c n)^(k*(k+1)/2) * k.factorial)

theorem moment_limit (c : ℝ) (k : ℕ) :
    Tendsto (fun n => moment c n k) atTop (𝓝 (exp (-c)^k / k.factorial)) := by
  have h (r : ℕ) :
      Tendsto (fun n : ℕ => ∏ j ∈ range r, (1 - (j:ℝ)/n)) atTop (𝓝 1) := by
    induction r with
    | zero => simp
    | succ r ih =>
      have hr : Tendsto (fun n : ℕ => (r:ℝ)/n) atTop (𝓝 0) :=
        tendsto_const_nhds.div_atTop tendsto_natCast_atTop_atTop
      simpa [prod_range_succ] using ih.mul ((tendsto_const_nhds (x := (1:ℝ))).sub hr)
  have hr := (((tendsto_const_nhds (x := (1:ℝ))).sub (edge_small c).1).pow
    (k*(k+1)/2)).mul_const (k.factorial:ℝ)
  have ht := ((h k).mul ((scale_limit c).pow k)).div hr (by simp [Nat.factorial_ne_zero])
  simpa [moment,Pi.div_def] using ht


def alt (r m : ℕ) := ∑ k ∈ range (m+1), (-1:ℝ)^k * r.choose k

theorem alternating (r m : ℕ) : alt (r+1) m = (-1:ℝ)^m * r.choose m := by
  induction m with
  | zero => simp [alt]
  | succ m ih =>
    rw [alt, sum_range_succ, ← alt, ih,Nat.choose_succ_succ, Nat.cast_add, pow_succ]
    ring

def binMoment (P : ℕ → ℕ → ℝ) (n k : ℕ) :=
  ∑ r ∈ range (n+1), P n r * r.choose k
def trunc (P : ℕ → ℕ → ℝ) (n m : ℕ) :=
  ∑ k ∈ range (m+1), (-1:ℝ)^k * binMoment P n k

theorem split (P : ℕ → ℕ → ℝ) (n m : ℕ) :
    trunc P n m = P n 0 + (-1:ℝ)^m * ∑ r ∈ range n, P n (r+1) * r.choose m := by
  have h : trunc P n m = ∑ r ∈ range (n+1), P n r * alt r m := by
    unfold trunc binMoment alt
    simp only [mul_sum]
    rw [sum_comm]
    exact sum_congr rfl fun r _ => sum_congr rfl fun k _ => by ring
  have hz : alt 0 m = 1 := by
    rw [alt, sum_range_succ']
    simp
  rw [h, sum_range_succ', hz, mul_one, add_comm, mul_sum]
  congr 1
  exact sum_congr rfl fun r _ => by rw [alternating]; ring

theorem no_isolate (P : ℕ → ℕ → ℝ) (c : ℝ) (hp : ∀ n r, 0 ≤ P n r)
    (model : ∀ k, ∀ᶠ n in atTop, binMoment P n k = moment c n k) :
    Tendsto (fun n => P n 0) atTop (𝓝 (exp (-exp (-c)))) := by
  let a := fun k : ℕ => (-exp (-c))^k / (k.factorial:ℝ)
  have hs : Tendsto (fun m => ∑ k ∈ range m, a k) atTop (𝓝 (exp (-exp (-c)))) := by
    have he := (NormedSpace.expSeries_div_hasSum_exp (-exp (-c))).tendsto_sum_nat
    rw [← Real.exp_eq_exp_ℝ] at he
    exact he
  have ht (m : ℕ) : Tendsto (fun n => trunc P n m) atTop (𝓝 (∑ k ∈ range (m+1), a k)) := by
    apply tendsto_finsetSum (f := fun k n => (-1:ℝ)^k * binMoment P n k)
    intro k _
    have hk : Tendsto (fun n => binMoment P n k) atTop (𝓝 (exp (-c)^k / k.factorial)) :=
      (moment_limit c k).congr' ((model k).mono fun n hn => hn.symm)
    have he : a k = (-1:ℝ)^k * (exp (-c)^k / k.factorial) := by
      unfold a
      rw [show -exp (-c) = -1 * exp (-c) by ring, mul_pow, mul_div_assoc]
    rw [he]
    exact hk.const_mul _
  have hn (n m : ℕ) : 0 ≤ ∑ r ∈ range n, P n (r+1) * r.choose m :=
    sum_nonneg (fun r _ => mul_nonneg (hp n _) (by positivity))
  rw [tendsto_order]
  constructor
  · intro b hb
    obtain ⟨m,hm⟩ := eventually_atTop.mp (hs.eventually (lt_mem_nhds hb))
    filter_upwards [(ht (2*m+1)).eventually (lt_mem_nhds (hm (2*m+1+1) (by omega)))] with n nh
    have he : trunc P n (2*m+1) ≤ P n 0 := by
      rw [split, pow_succ, pow_mul]
      norm_num
      exact hn n _
    exact lt_of_lt_of_le nh he
  · intro b hb
    obtain ⟨m,hm⟩ := eventually_atTop.mp (hs.eventually (gt_mem_nhds hb))
    filter_upwards [(ht (2*m)).eventually (gt_mem_nhds (hm (2*m+1) (by omega)))] with n nh
    have he : P n 0 ≤ trunc P n (2*m) := by
      rw [split, pow_mul]
      norm_num
      exact hn n _
    exact lt_of_le_of_lt he nh

theorem connectivity (P : ℕ → ℕ → ℝ) (C : ℕ → ℝ) (c : ℝ) (hp : ∀ n r, 0 ≤ P n r)
    (model : ∀ k, ∀ᶠ n in atTop, binMoment P n k = moment c n k)
    (other : Tendsto (fun n => P n 0 - C n) atTop (𝓝 0)) :
    Tendsto C atTop (𝓝 (exp (-exp (-c)))) := by
  simpa using (no_isolate P c hp model).sub other


end
end LeanMath.Isolation
