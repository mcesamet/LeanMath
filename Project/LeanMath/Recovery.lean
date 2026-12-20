import LeanMath.Engine

/-! Finite stochastic dynamics. No function-valued law is assumed.
The same decoder must work for every possible initial state. -/
namespace LeanMath.Recovery

open Finset
variable {S : Type} [Fintype S]

structure Channel (S : Type) [Fintype S] where
  p : S → S → ℝ
  nonneg : ∀ x y, 0 ≤ p x y
  total : ∀ x, ∑ y, p x y = 1

def Recovers (P Q : Channel S) (ε : ℝ) : Prop :=
  ∀ x, 1 - ε ≤ ∑ y, P.p x y * Q.p y x

def ArbitraryRecovery (P : Channel S) : Prop :=
  ∀ ε : ℝ, 0 < ε → ∃ Q, Recovers P Q ε

/-- Every row is concentrated on the stated permutation. -/
def Implements (P : Channel S) (π : Equiv.Perm S) : Prop :=
  ∀ x, P.p x (π x) = 1

theorem entry_le (P : Channel S) (x y : S) : P.p x y ≤ 1 := by
  calc
    _ ≤ ∑ j, P.p x j := single_le_sum (fun j _ => P.nonneg x j) (mem_univ y)
    _ = 1 := P.total x

theorem two_le (P : Channel S) (x : S) {y z : S} (hne : y ≠ z) :
    P.p x y + P.p x z ≤ 1 := by
  classical
  calc
    _ = ∑ j ∈ ({y,z} : Finset S), P.p x j := (sum_pair hne).symm
    _ ≤ ∑ j, P.p x j :=
      sum_le_sum_of_subset_of_nonneg (subset_univ _) (fun j _ _ => P.nonneg x j)
    _ = 1 := P.total x

theorem one_majority (P : Channel S) (x : S) {y z : S}
    (hy : 1/2 < P.p x y) (hz : 1/2 < P.p x z) : y = z := by
  by_contra h
  linarith [two_le P x h]

/-- A high average forces at least one decoder entry to be high. -/
theorem decoder_witness {P Q : Channel S} {ε : ℝ} (h : Recovers P Q ε) (x : S) :
    ∃ y, 1 - ε ≤ Q.p y x := by
  obtain ⟨y,_,hm⟩ := exists_max_image univ (fun j => Q.p j x) ⟨x,mem_univ _⟩
  refine ⟨y, (h x).trans ?_⟩
  calc
    _ ≤ ∑ j, P.p x j * Q.p y x :=
      sum_le_sum (fun j hj => mul_le_mul_of_nonneg_left (hm j hj) (P.nonneg x j))
    _ = Q.p y x := by rw [← sum_mul, P.total, one_mul]

theorem decoder_permutation {P Q : Channel S} {ε : ℝ}
    (h : Recovers P Q ε) (he : ε < 1/2) :
    ∃ π : Equiv.Perm S, ∀ x, 1 - ε ≤ Q.p (π x) x := by
  choose f hf using decoder_witness h
  have hinj : Function.Injective f := by
    intro x y e
    have hw := hf x
    rw [e] at hw
    exact one_majority Q (f y) (by linarith) (by linarith [hf y])
  exact ⟨Equiv.ofBijective f ⟨hinj,Finite.surjective_of_injective hinj⟩,hf⟩

theorem wrong_decode {Q : Channel S} {ε : ℝ} (π : Equiv.Perm S)
    (good : ∀ x, 1 - ε ≤ Q.p (π x) x) (x y : S) (h : y ≠ π x) :
    Q.p y x ≤ ε := by
  obtain ⟨z,rfl⟩ := π.surjective y
  have hx : x ≠ z := by rintro rfl; exact h rfl
  linarith [two_le Q (π z) hx, good z]

theorem recovery_upper {P Q : Channel S} {ε : ℝ} (π : Equiv.Perm S)
    (good : ∀ x, 1 - ε ≤ Q.p (π x) x) (x : S) :
    (∑ y, P.p x y * Q.p y x) ≤ ε + P.p x (π x) * (1-ε) := by
  classical
  calc
    _ ≤ ∑ y, (P.p x y * ε + if y = π x then P.p x y * (1-ε) else 0) := by
      apply sum_le_sum
      intro y _
      split
      next e =>
        have h := mul_le_mul_of_nonneg_left (entry_le Q y x) (P.nonneg x y)
        linarith
      next e =>
        rw [add_zero]
        exact mul_le_mul_of_nonneg_left (wrong_decode π good x y e) (P.nonneg x y)
    _ = _ := by rw [sum_add_distrib, ← sum_mul, P.total, one_mul, sum_ite_eq', ite_eq_left (mem_univ _)]

/-- Sharp pointwise guarantee for an arbitrary stochastic decoder. -/
theorem recovery_bound {P Q : Channel S} {ε : ℝ} (h : Recovers P Q ε) (he : ε < 1/2) :
    ∃ π : Equiv.Perm S, ∀ x, (1-2*ε)/(1-ε) ≤ P.p x (π x) := by
  obtain ⟨π, good⟩ := decoder_permutation h he
  refine ⟨π, fun x => ?_⟩
  rw [div_le_iff₀ (by linarith : 0 < 1-ε)]
  linarith [h x, recovery_upper (P := P) π good x]

theorem high_mass {P Q : Channel S} {ε : ℝ} (h : Recovers P Q ε)
    (hn : 0 ≤ ε) (he : ε ≤ 1/8) :
    ∃ π : Equiv.Perm S, ∀ x, 1-2*ε ≤ P.p x (π x) := by
  obtain ⟨π, good⟩ := decoder_permutation h (by linarith)
  refine ⟨π, fun x => ?_⟩
  linarith [h x, recovery_upper (P := P) π good x, mul_nonneg (P.nonneg x (π x)) hn]

theorem rigidity {P : Channel S} (h : ArbitraryRecovery P) :
    ∃ π : Equiv.Perm S, Implements P π := by
  obtain ⟨Q,hQ⟩ := h (1/8) (by norm_num)
  obtain ⟨π,hπ⟩ := high_mass hQ (by norm_num) le_rfl
  refine ⟨π,fun x => le_antisymm (entry_le P _ _) ?_⟩
  by_contra! bad
  let δ := (1 - P.p x (π x))/8
  have hd : 0 < δ := by unfold δ; linarith
  have hu : δ ≤ 1/8 := by unfold δ; linarith [P.nonneg x (π x)]
  obtain ⟨D,hD⟩ := h δ hd
  obtain ⟨σ,hσ⟩ := high_mass hD hd.le hu
  have hx : σ x = π x := one_majority P x (by linarith [hσ x]) (by linarith [hπ x])
  have hm := hσ x
  rw [hx] at hm
  unfold δ at hm
  linarith

noncomputable def reverse (π : Equiv.Perm S) : Channel S := by
  classical
  exact ⟨fun y x => if y = π x then 1 else 0,
    fun y x => by split <;> norm_num,
    fun y => by simp only [← π.symm_apply_eq]; simp⟩

theorem perfect_inverse {P : Channel S} {π : Equiv.Perm S} (h : Implements P π) :
    Recovers P (reverse π) 0 := by
  intro x
  calc
    1 - 0 = P.p x (π x) * (reverse π).p (π x) x := by simp [reverse, h x]
    _ ≤ _ := single_le_sum (fun y _ => mul_nonneg (P.nonneg x y) ((reverse π).nonneg y x))
      (mem_univ _)

theorem recovery_iff (P : Channel S) :
    ArbitraryRecovery P ↔ ∃! π : Equiv.Perm S, Implements P π := by
  constructor
  · intro h
    obtain ⟨π,hπ⟩ := rigidity h
    refine ⟨π,hπ,?_⟩
    intro σ hσ
    exact Equiv.ext (fun x => one_majority P x (by rw [hσ x]; norm_num) (by rw [hπ x]; norm_num))
  · rintro ⟨π,hπ,_⟩ ε he
    exact ⟨reverse π, fun x => le_trans (by linarith) (perfect_inverse hπ x)⟩


def Possible (P : Channel S) (u : ℕ → S) : Prop :=
  ∀ n, 0 < P.p (u n) (u (n+1))

theorem support_iff {P : Channel S} {π : Equiv.Perm S} (h : Implements P π) (x y : S) :
    0 < P.p x y ↔ y = π x := by
  constructor
  · intro ht
    by_contra bad
    linarith [h x, two_le P x bad]
  · rintro rfl
    rw [h x]
    exact zero_lt_one

theorem recovered_path {P : Channel S} {π : Equiv.Perm S} (h : Implements P π)
    {u : ℕ → S} (hu : Possible P u) (n : ℕ) : u n = π^[n] (u 0) := by
  induction n with
  | zero => rfl
  | succ n ih => rw [(support_iff h _ _).mp (hu n), ih, Function.iterate_succ_apply']

/-- One common state fixes the entire past and future of any possible paths. -/
theorem laplace_recovery {P : Channel S} (h : ArbitraryRecovery P)
    {u v : ℕ → S} (hu : Possible P u) (hv : Possible P v)
    (n : ℕ) (same : u n = v n) : u = v := by
  obtain ⟨π,hπ⟩ := rigidity h
  have start : u 0 = v 0 := by
    apply π.injective.iterate n
    rw [← recovered_path hπ hu, ← recovered_path hπ hv, same]
  funext k
  rw [recovered_path hπ hu, recovered_path hπ hv, start]

/-- The probability of following the distinguished path for n steps. -/
noncomputable def track (P : Channel S) (π : Equiv.Perm S) (x : S) : ℕ → ℝ
  | 0 => 1
  | n+1 => track P π x n * P.p (π^[n] x) (π (π^[n] x))

theorem path_bound {P Q : Channel S} {ε : ℝ} (h : Recovers P Q ε) (he : ε < 1/2) :
    ∃ π : Equiv.Perm S, ∀ x n, ((1-2*ε)/(1-ε))^n ≤ track P π x n := by
  obtain ⟨π,hπ⟩ := recovery_bound h he
  refine ⟨π,fun x n => ?_⟩
  have hn : 0 ≤ (1-2*ε)/(1-ε) := div_nonneg (by linarith) (by linarith)
  induction n with
  | zero => simp [track]
  | succ n ih =>
    rw [track, pow_succ]
    exact mul_le_mul ih (hπ _) hn ((pow_nonneg hn _).trans ih)

/-- A two-state channel saturates the lower bound for every error below 1/2. -/
theorem sharp_recovery (ε : ℝ) (hn : 0 ≤ ε) (he : ε < 1/2) :
    ∃ P Q : Channel Bool, Recovers P Q ε ∧
      (∀ π : Equiv.Perm Bool, ∃ x, P.p x (π x) ≤ (1-2*ε)/(1-ε)) ∧
      (0 < ε → ¬ ArbitraryRecovery P) := by
  let a := (1-2*ε)/(1-ε)
  have hd : 0 < 1-ε := by linarith
  have ha : 0 < a := div_pos (by linarith) hd
  have hb : a ≤ 1 := (div_le_iff₀ hd).mpr (by linarith)
  let P : Channel Bool := {
    p := fun x y => if x then (if y then a else 1-a) else (if y then 0 else 1)
    nonneg := by intro x y; cases x <;> cases y <;> simp <;> linarith
    total := by intro x; cases x <;> simp }
  let Q : Channel Bool := {
    p := fun y x => if y then (if x then 1 else 0) else (if x then ε else 1-ε)
    nonneg := by intro x y; cases x <;> cases y <;> simp <;> linarith
    total := by intro x; cases x <;> simp }
  refine ⟨P,Q,?_,?_,?_⟩
  · intro x
    have eq : a * (1-ε) = 1-2*ε := div_mul_cancel₀ _ hd.ne'
    cases x <;> simp [P,Q]
    linarith
  · intro π
    by_cases h : π false = false
    · have h' : π true = true := by
        cases ht : π true
        · exact False.elim ((by decide : true ≠ false) (π.injective (ht.trans h.symm)))
        · rfl
      exact ⟨true, by simp [P,h',a]⟩
    · exact ⟨false, by simp [P, Bool.eq_true_of_not_eq_false h]; exact ha.le⟩
  · intro hp recov
    obtain ⟨π,hπ⟩ := rigidity recov
    have lt : a < 1 := (div_lt_iff₀ hd).mpr (by linarith)
    have ht := hπ true
    cases hv : π true <;> rw [hv] at ht <;> simp [P] at ht <;> linarith


/-- Time can be inverted on the realized input even while a fresh bit is added.
The two branches can each be given probability 1/2. -/
theorem infinite_counterexample :
    ∃ (step : ℕ → Bool → ℕ) (decode : ℕ → ℕ),
      (∀ x b, decode (step x b) = x) ∧
      (∀ x, step x true ≠ step x false) ∧
      (∀ y, ∃ x b, step x b = y) := by
  refine ⟨fun x b => 2*x + b.toNat, fun y => y / 2, ?_, ?_, ?_⟩
  · intro x b
    cases b <;> simp
    omega
  · intro x
    simp
  · intro y
    refine ⟨y / 2, decide (y % 2 = 1), ?_⟩
    by_cases h : y % 2 = 1 <;> simp [h] <;> omega

theorem one_percent {P Q : Channel S} (h : Recovers P Q (1/100)) :
    ∃ π : Equiv.Perm S, ∀ x n, (98/99 : ℝ)^n ≤ track P π x n := by
  have h' := path_bound h (by norm_num)
  norm_num at h' ⊢
  exact h'

end LeanMath.Recovery
