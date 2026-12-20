import LeanMath.References

/-! Bruss' finite odds algorithm in Bellman form. A list encodes independent
trials by finite nonnegative odds r. The corresponding success probability
is r/(1+r), so certain trials are excluded. -/
namespace LeanMath.Stopping
noncomputable section
open Real Filter Topology Finset

def Valid (l : List ℝ) := ∀ r ∈ l, 0 ≤ r
def noHit : List ℝ → ℝ
  | [] => 1
  | r :: l => noHit l / (1+r)
def one : List ℝ → ℝ
  | [] => 0
  | r :: l => (one l + r * noHit l) / (1+r)
/-- After failure continue. After success compare stopping (no further
success) with continuation. The two branches have a common denominator. -/
def value : List ℝ → ℝ
  | [] => 0
  | r :: l => (value l + r * max (noHit l) (value l)) / (1+r)

theorem tail {r : ℝ} {l : List ℝ} (h : Valid (r::l)) : 0 ≤ r ∧ Valid l :=
  ⟨h r (by simp), fun a ha => h a (by simp [ha])⟩

theorem single (l : List ℝ) : one l = noHit l * l.sum := by
  induction l with
  | nil => simp [one, noHit]
  | cons r l ih =>
    rw [one, ih, noHit, List.sum_cons]
    ring

theorem lower {l : List ℝ} (h : Valid l) : exp (-l.sum) ≤ noHit l := by
  induction l with
  | nil => simp [noHit]
  | cons r l ih =>
    obtain ⟨hr,ht⟩ := tail h
    rw [noHit, List.sum_cons, neg_add, exp_add, exp_neg, le_div_iff₀ (by positivity)]
    have he := add_one_le_exp r
    rw [add_comm r 1] at he
    exact (mul_le_mul_of_nonneg_left he (by positivity)).trans
      (by rw [mul_comm (exp r)⁻¹, mul_assoc, inv_mul_cancel₀ (exp_pos r).ne', mul_one]; exact ih ht)

theorem bellman {l : List ℝ} (h : Valid l) :
    one l ≤ value l ∧ (l.sum ≤ 1 → value l = one l) := by
  induction l with
  | nil => simp [one, value]
  | cons r l ih =>
    obtain ⟨hr,ht⟩ := tail h
    have hp := (exp_pos _).trans_le (lower ht)
    have hi := ih ht
    rw [one, value, List.sum_cons]
    refine ⟨div_le_div_of_nonneg_right
      (add_le_add hi.1 (mul_le_mul_of_nonneg_left (le_max_left _ _) hr)) (by positivity), ?_⟩
    intro hu
    have hl : l.sum ≤ 1 := by linarith
    have hq : one l ≤ noHit l := by rw [single]; nlinarith
    rw [hi.2 hl, max_eq_left hq]

/-- Stopping is optimal, tie included when the suffix odds sum to one. -/
theorem stop_iff {l : List ℝ} (h : Valid l) :
    value l ≤ noHit l ↔ l.sum ≤ 1 := by
  have hp := (exp_pos _).trans_le (lower h)
  have hb := bellman h
  constructor
  · intro hv
    have ht := hb.1.trans hv
    rw [single] at ht
    nlinarith
  · intro hs
    rw [hb.2 hs, single]
    nlinarith

theorem skip {r : ℝ} {l : List ℝ} (h : Valid (r::l)) (hs : 1 ≤ l.sum) :
    value (r::l) = value l := by
  obtain ⟨hr,ht⟩ := tail h
  have hp := (exp_pos _).trans_le (lower ht)
  have hv := (bellman ht).1
  rw [single] at hv
  rw [value, max_eq_right (show noHit l ≤ value l by nlinarith)]
  field_simp

theorem crossing {r : ℝ} {l : List ℝ} (h : Valid (r::l))
    (ht : l.sum ≤ 1) (hc : 1 ≤ r + l.sum) :
    value (r::l) = noHit (r::l) * (r+l.sum) ∧ exp (-1) ≤ value (r::l) := by
  obtain ⟨hr,hl⟩ := tail h
  have he : value (r::l) = noHit (r::l) * (r+l.sum) := by
    rw [value, max_eq_left ((stop_iff hl).mpr ht), (bellman hl).2 ht, single, noHit]
    ring
  refine ⟨he, ?_⟩
  rw [he, noHit, div_mul_eq_mul_div, le_div_iff₀ (by positivity)]
  have hh : 1+r ≤ exp (1-l.sum) * (r+l.sum) := by
    have h₁ := mul_nonneg (sub_nonneg.mpr ht) (sub_nonneg.mpr hc)
    have h₂ := mul_le_mul_of_nonneg_right (add_one_le_exp (1-l.sum))
      (show 0 ≤ r+l.sum by linarith)
    nlinarith
  refine (mul_le_mul_of_nonneg_left hh (exp_pos _).le).trans ?_
  rw [← mul_assoc, ← exp_add, show (-1:ℝ)+(1-l.sum) = -l.sum by ring]
  exact mul_le_mul_of_nonneg_right (lower hl) (by linarith)

theorem odds_bound {l : List ℝ} (h : Valid l) (hs : 1 ≤ l.sum) :
    exp (-1) ≤ value l := by
  induction l with
  | nil => norm_num at hs
  | cons r l ih =>
    rcases le_total l.sum 1 with ht|ht
    · exact (crossing h ht (by simpa using hs)).2
    · rw [skip h ht]; exact ih (tail h).2 ht

/-- The normalized secretary objective after discarding fraction x. -/
def secretary (x : ℝ) := -x * log x

theorem optimum {x : ℝ} (hx : 0 < x) :
    secretary x ≤ exp (-1) ∧ (secretary x = exp (-1) ↔ x = exp (-1)) := by
  by_cases h : x = exp (-1)
  · simp [h, secretary]
  have hn : exp (-1)/x ≠ 1 := fun he => h ((div_eq_one_iff_eq hx.ne').mp he).symm
  have he := log_lt_sub_one_of_pos (by positivity) hn
  rw [log_div (exp_pos _).ne' hx.ne', log_exp] at he
  have ht := (lt_div_iff₀ hx).mp (show -log x < exp (-1)/x by linarith)
  have hs : secretary x < exp (-1) := by unfold secretary; linarith
  exact ⟨hs.le, iff_of_false hs.ne h⟩


/-- After k rejections, record odds at the next m positions. -/
def records (k : ℝ) : ℕ → List ℝ
  | 0 => []
  | m+1 => 1/k :: records (k+1) m

theorem record_law {k : ℝ} (hk : 0 < k) (m : ℕ) :
    Valid (records k m) ∧ noHit (records k m) = k/(k+m) ∧
    log ((k+m)/k) ≤ (records k m).sum ∧
    (records k m).sum ≤ 1/k + log ((k+m)/k) := by
  induction m generalizing k with
  | zero => simp [records, Valid, noHit, hk.ne', hk.le]
  | succ m ih =>
    obtain ⟨hv,hq,hl,hu⟩ := ih (k := k+1) (by positivity)
    rw [records, noHit, hq, List.sum_cons, Nat.cast_succ, ← add_assoc, add_right_comm k (m:ℝ) 1]
    refine ⟨?_, ?_, ?_, ?_⟩
    · intro a ha
      rcases List.mem_cons.mp ha with rfl|ha
      · positivity
      · exact hv _ ha
    · field_simp
    · have h := log_le_sub_one_of_pos (show 0 < (k+1)/k by positivity)
      rw [show (k+1)/k - 1 = 1/k by field_simp; ring] at h
      rw [log_div (by positivity) (by positivity)] at hl h ⊢
      linarith
    · have h := log_le_sub_one_of_pos (show 0 < k/(k+1) by positivity)
      rw [show k/(k+1) - 1 = -(1/(k+1)) by field_simp; ring] at h
      rw [log_div (by positivity) (by positivity)] at hu h ⊢
      linarith

/-- Crossing with k rejected, N in total, and exact optimal value V. -/
def Cut (N V k : ℝ) :=
  |k / N - exp (-1)| ≤ 1 / N ∧ exp (-1) ≤ V ∧ V ≤ exp (-1) + 2/N

theorem record_cut {k : ℝ} (hk : 0 < k) (m : ℕ)
    (ha : 1 ≤ (records k (m+1)).sum) (hb : (records (k+1) m).sum ≤ 1) :
    Cut (k+(↑(m+1:ℕ):ℝ)) (value (records k (m+1))) k := by
  let N := k+(↑(m+1:ℕ):ℝ)
  have hn : 0 < N := by unfold N; positivity
  obtain ⟨hv,hq,_,hu⟩ := record_law hk (m+1)
  have h₁ := (record_law (k := k+1) (by positivity) m).2.2.1.trans hb
  rw [show k+1+m = N by unfold N; push_cast; ring] at h₁
  have h₂ : 1 - 1/k ≤ log (N/k) := by unfold N; linarith
  have he : k-1 ≤ N*exp (-1) := by
    have h := exp_le_exp.mpr h₂
    rw [exp_sub, exp_log (by positivity)] at h
    have hl := mul_le_mul_of_nonneg_right (add_one_le_exp (-(1/k))) (show 0 < exp 1 by positivity).le
    rw [exp_neg (1/k), mul_comm (exp (1/k))⁻¹ (exp 1), ← div_eq_mul_inv] at hl
    have hx : (1-1/k)*exp 1 ≤ N/k := by linarith
    rw [exp_neg, ← div_eq_mul_inv, le_div_iff₀ (by positivity)]
    have hy := (le_div_iff₀ hk).mp hx
    rw [show (1-1/k)*exp 1*k = (k-1)*exp 1 by field_simp] at hy
    exact hy
  have hd : N*exp (-1) ≤ k+1 := by
    rw [log_le_iff_le_exp (by positivity), div_le_iff₀ (by positivity)] at h₁
    rw [exp_neg, ← div_eq_mul_inv, div_le_iff₀ (by positivity)]
    linarith
  have hv' := odds_bound hv ha
  have hu' : value (records k (m+1)) = k/N * (records k (m+1)).sum := by
    rw [← hq]
    rw [records] at hv ha ⊢
    rw [List.sum_cons] at ha ⊢
    exact (crossing hv hb ha).1
  change Cut N _ k
  refine ⟨abs_le.mpr ⟨?_,?_⟩,hv',?_⟩
  · field_simp
    linarith
  · field_simp
    linarith
  · have hh : (records k (m+1)).sum ≤ 1/k+1 := by rw [records, List.sum_cons]; linarith
    rw [hu']
    refine (mul_le_mul_of_nonneg_left hh (by positivity)).trans ?_
    field_simp
    linarith

theorem find_cut {k : ℝ} (hk : 0 < k) (m : ℕ) (ha : 1 ≤ (records k m).sum) :
    ∃ j : ℕ, j < m ∧ Cut (k+m) (value (records k m)) (k+j) := by
  induction m generalizing k with
  | zero => norm_num [records] at ha
  | succ m ih =>
    by_cases hb : (records (k+1) m).sum ≤ 1
    · exact ⟨0, by omega, by simpa using record_cut hk m ha hb⟩
    have ht := le_of_not_ge hb
    obtain ⟨j,hj,hd⟩ := ih (by positivity) ht
    refine ⟨j+1,by omega,?_⟩
    have hv := (record_law hk (m+1)).1
    rw [records] at hv ⊢
    rw [skip hv ht, Nat.cast_succ, Nat.cast_succ,
      show k+(m+1) = k+1+m by ring, show k+(j+1) = k+1+j by ring]
    exact hd

theorem secretary_finite (n : ℕ) :
    ∃ j : ℕ, j < n+1 ∧ Cut ((n:ℝ)+2) (value (records 1 (n+1))) (1+j) := by
  have hs : 1 ≤ (records 1 (n+1)).sum := by
    rw [records, List.sum_cons, one_div, inv_one]
    exact le_add_of_nonneg_right (List.sum_nonneg (record_law (by norm_num) _).1)
  have ht := find_cut (by norm_num) (n+1) hs
  rw [Nat.cast_succ, show (1:ℝ)+(n+1) = n+2 by ring] at ht
  exact ht

theorem secretary_limit :
    Tendsto (fun n : ℕ => value (records 1 (n+1))) atTop (𝓝 (exp (-1))) := by
  have hn : Tendsto (fun n : ℕ => (n:ℝ)+2) atTop atTop :=
    tendsto_atTop_mono (fun n => by linarith) tendsto_natCast_atTop_atTop
  have hu := (tendsto_const_nhds (x := exp (-1))).add (hn.const_div_atTop 2)
  rw [add_zero] at hu
  exact tendsto_of_tendsto_of_tendsto_of_le_of_le tendsto_const_nhds hu
    (fun n => (secretary_finite n).choose_spec.2.2.1)
    (fun n => (secretary_finite n).choose_spec.2.2.2)


end
end LeanMath.Stopping
