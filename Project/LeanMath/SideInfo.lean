import LeanMath.Channels

/-! Zero-error identification. A message is an arbitrary fixed-width binary word.
The encoder has access to the hidden alternative and hence to its observation. -/
namespace LeanMath.SideInfo
noncomputable section
open Real Finset
abbrev Word (k : ℕ) := Fin k → Bool

variable {X Y : Type}
def Recoverable (obs : X → Y) (k : ℕ) :=
  ∃ msg : X → Word k, Function.Injective (fun x => (obs x, msg x))

theorem decoder [Nonempty X] (obs : X → Y) (k : ℕ) :
    Recoverable obs k ↔ ∃ (send : X → Word k) (read : Y × Word k → X),
      ∀ x, read (obs x,send x) = x := by
  constructor
  · rintro ⟨msg,h⟩
    exact ⟨msg,_,Function.leftInverse_invFun h⟩
  · rintro ⟨msg,r,h⟩
    exact ⟨msg,Function.LeftInverse.injective (g := r) h⟩

theorem per_observation (obs : X → Y) (k : ℕ) :
    Recoverable obs k ↔ ∀ y, Nonempty ({x // obs x = y} ↪ Word k) := by
  constructor
  · rintro ⟨msg,hinj⟩ y
    refine ⟨⟨fun x => msg x.val,?_⟩⟩
    intro a b hab
    exact Subtype.ext (hinj (Prod.ext (a.property.trans b.property.symm) hab))
  · intro h
    let enc := fun y => Classical.choice (h y)
    refine ⟨fun x => enc (obs x) ⟨x,rfl⟩,?_⟩
    intro x z hx
    have aux (a b : X) (y : Y) (ha : obs a = y) (hb : obs b = y)
        (he : enc (obs a) ⟨a,rfl⟩ = enc (obs b) ⟨b,rfl⟩) : a = b := by
      have q (w : X) (hw : obs w = y) : enc (obs w) ⟨w,rfl⟩ = enc y ⟨w,hw⟩ := by
        cases hw
        rfl
      rw [q a ha, q b hb] at he
      exact congrArg Subtype.val ((enc y).injective he)
    exact aux x z _ (congrArg Prod.fst hx) rfl (congrArg Prod.snd hx)

theorem fixed_width [Fintype X] (obs : X → Y) (k : ℕ) :
    Recoverable obs k ↔ ∀ y, Nat.card {x // obs x = y} ≤ 2^k := by
  classical
  rw [per_observation]
  refine forall_congr' fun y => ?_
  rw [Nat.card_eq_fintype_card, show 2^k = Fintype.card (Word k) by simp [Word]]
  exact ⟨fun h => Fintype.card_le_of_injective _ h.some.injective,
    Function.Embedding.nonempty_of_card_le⟩

theorem constant_observation [Fintype X] (obs : X → Y) (h : ∀ x z, obs x = obs z) (k : ℕ) :
    Recoverable obs k ↔ Fintype.card X ≤ 2^k := by
  rw [show 2^k = Fintype.card (Word k) by simp [Word]]
  constructor
  · rintro ⟨msg,hinj⟩
    exact Fintype.card_le_of_injective msg (fun {a b} he => hinj (Prod.ext (h a b) he))
  · intro he
    obtain ⟨e⟩ := Function.Embedding.nonempty_of_card_le he
    exact ⟨e, fun {_ _} h => e.injective (congrArg Prod.snd h)⟩

/-- The maximum number of equally likely alternatives guessed correctly
in any one observation class. Divide by its size for uniform success. -/
theorem guess_bound [Fintype X] [DecidableEq X] {k : ℕ}
    (msg : X → Word k) (read : Word k → X) :
    #{x | read (msg x) = x} ≤ min (Fintype.card X) (2^k) := by
  refine le_min (card_le_univ _) ?_
  have hi : Set.InjOn msg ↑(univ.filter (fun x => read (msg x) = x)) := by
    intro a ha b hb he
    exact ((mem_filter.mp ha).2.symm.trans (congrArg read he)).trans (mem_filter.mp hb).2
  have ht := card_le_univ (image msg (univ.filter (fun x => read (msg x) = x)))
  rw [card_image_iff.mpr hi] at ht
  simpa [Word, Fintype.card_fun] using ht

theorem attainable [Fintype X] [Nonempty X] [DecidableEq X] (k : ℕ) :
    ∃ (msg : X → Word k) (read : Word k → X),
      #{x | read (msg x) = x} = min (Fintype.card X) (2^k) := by
  classical
  rcases le_total (Fintype.card X) (Fintype.card (Word k)) with h|h
  · obtain ⟨e⟩ := Function.Embedding.nonempty_of_card_le h
    refine ⟨e,Function.invFun e,le_antisymm (guess_bound _ _) ?_⟩
    have hi := Function.leftInverse_invFun e.injective
    simp [hi _]
  · obtain ⟨e⟩ := Function.Embedding.nonempty_of_card_le h
    refine ⟨Function.invFun e,e,le_antisymm (guess_bound _ _) ?_⟩
    have hi := Function.leftInverse_invFun e.injective
    have hs : univ.image e ⊆ univ.filter (fun x => e (Function.invFun e x) = x) := by
      intro a ha
      obtain ⟨b,_,rfl⟩ := mem_image.mp ha
      simp [hi b]
    have hh := card_le_card hs
    rw [card_image_of_injective _ e.injective, card_univ] at hh
    exact (min_le_right _ _).trans (by simpa [Word, Fintype.card_fun] using hh)

theorem n_signs (n k : ℕ) :
    Recoverable (fun _ : Word n => ()) k ↔ n ≤ k := by
  rw [constant_observation _ (fun _ _ => rfl)]
  simp only [Word, Fintype.card_fun, Fintype.card_bool, Fintype.card_fin]
  exact pow_le_pow_iff_right₀ (by decide)


/- Application to the already installed periodic example. The observation is
the aggregate density and current, never the hidden component's current. -/
open LeanMath.Channels
abbrev Direction := Option Bool
def rate : Direction → ℝ
  | none => 0
  | some true => 1
  | some false => -1

def observed (d : Direction) (t x : ℝ) : ℝ × ℝ :=
  match d with
  | none => (ρ (resting ringWeight t x), j (resting ringWeight t x) ())
  | some _ => (∑ i, ρ (moving ringWeight 1 t x i), ∑ i, j (moving ringWeight 1 t x i) ())

theorem invisible (a b : Direction) : observed a = observed b := by
  have h (d : Direction) : observed d = observed none := by
    funext t x
    have hm := ((ring_counterexample t).2 x).1
    cases d with
    | none => rfl
    | some _ => exact Prod.ext hm.mass (hm.current ())
  exact (h a).trans (h b).symm

theorem guided (d : Direction) (t x : ℝ) :
    v (mode ringWeight (rate d) t x) () = rate d := by
  have h := mode_data ringWeight (rate d) t x
  have hp : 0 < ringWeight := by unfold ringWeight; positivity
  rw [v,h.1,h.2.2.1]
  field_simp

/-- The initial phase φ is known in this family. -/
def angle (φ : ℝ) (d : Direction) (t : ℝ) := φ + rate d * t
def path (φ : ℝ) (d : Direction) (t : ℝ) :=
  (cos (angle φ d t),sin (angle φ d t))

theorem flow_unique (φ : ℝ) (d : Direction) (f : ℝ → ℝ) (h : f 0 = φ)
    (hf : ∀ t, HasDerivAt f (rate d) t) : f = angle φ d := by
  let g := fun t => f t - (φ + rate d*t)
  have hg (t : ℝ) : HasDerivAt g 0 t := by
    simpa [g, Pi.sub_def] using (hf t).sub (((hasDerivAt_id' t).const_mul (rate d)).const_add φ)
  funext t
  have he := is_const_of_deriv_eq_zero (fun x => (hg x).differentiableAt)
    (fun x => (hg x).deriv) t 0
  simpa [g,h,angle,sub_eq_zero] using he

/-- A quarter-turn sample, expressed relative to the known initial phase. -/
theorem witness (φ : ℝ) (d : Direction) :
    (path φ d (π/2)).2 * cos φ - (path φ d (π/2)).1 * sin φ = rate d := by
  unfold path angle
  simp only [← sin_sub, add_sub_cancel_left]
  rcases d with _|b
  · simp [rate]
  · cases b <;> simp [rate]

theorem distinct (φ : ℝ) : Function.Injective (path φ) := by
  intro a b he
  have ha := witness φ a
  rw [he, witness] at ha
  rcases a with _|(_|_) <;> rcases b with _|(_|_) <;> norm_num [rate] at *

theorem motion_bits (k : ℕ) :
    (Recoverable observed k ↔ 2 ≤ k) ∧
    (Recoverable (fun b : Bool => observed (some b)) k ↔ 1 ≤ k) := by
  rw [constant_observation observed invisible,
    constant_observation _ (fun b c => invisible (some b) (some c))]
  simp only [Direction, Fintype.card_option, Fintype.card_bool]
  constructor
  · constructor
    · intro h
      by_contra hx
      have h' : k = 0 ∨ k = 1 := by omega
      rcases h' with rfl|rfl <;> norm_num at h
    · intro h
      exact le_trans (show 2+1 ≤ 2^2 by decide) (Nat.pow_le_pow_right (by decide) h)
  · simpa using (pow_le_pow_iff_right₀ (show (1:ℕ) < 2 by decide) (n := 1) (m := k))

/-- A finite word cannot specify even a launch point restricted to an arc.
The impossibility holds even when the signed rate is already known. -/
theorem unknown_phase (d : Direction) (k : ℕ) :
    ¬ ∃ (msg : ℝ → Word k) (read : Word k → ℝ → ℝ × ℝ),
       ∀ φ, read (msg φ) = path φ d := by
  rintro ⟨msg,read,hr⟩
  let A := Set.Ioo (-(π/2)) (π/2)
  have : Infinite A := Set.Ioo.infinite (by linarith [pi_pos])
  have hi : Function.Injective (fun x : A => msg x.val) := by
    intro x y he
    change msg x.val = msg y.val at he
    have hh : path x.val d = path y.val d := by rw [← hr,← hr,he]
    have hs := congrArg (fun f : ℝ → ℝ × ℝ => (f 0).2) hh
    apply Subtype.ext
    apply injOn_sin ⟨x.property.1.le,x.property.2.le⟩ ⟨y.property.1.le,y.property.2.le⟩
    simpa [path,angle] using hs
  exact Infinite.not_finite (Finite.of_injective _ hi)


def distSq (u v : ℝ × ℝ) := (u.1 - v.1)^2 + (u.2 - v.2)^2

/-- Closed error disks in the observation plane, with squared radius B. -/
def Resolves (φ t B : ℝ) := ∀ a b : Direction, ∀ z,
  distSq (path φ a t) z ≤ B → distSq (path φ b t) z ≤ B → a = b

theorem separation (φ t B : ℝ) :
    Resolves φ t B ↔ ∀ a b, a ≠ b → 4*B < distSq (path φ a t) (path φ b t) := by
  constructor
  · intro hr a b hne
    by_contra! he
    let u := path φ a t
    let v := path φ b t
    let z := ((u.1 + v.1)/2,(u.2 + v.2)/2)
    apply hne
    apply hr a b z
    · have h : distSq u z = distSq u v / 4 := by simp only [distSq,z]; ring
      exact h.trans_le (by change distSq u v ≤ 4 * B at he; linarith)
    · have h : distSq v z = distSq u v / 4 := by simp only [distSq,z]; ring
      exact h.trans_le (by change distSq u v ≤ 4 * B at he; linarith)
  · intro h a b z ha hb
    by_contra he
    have hh := h a b he
    let u := path φ a t
    let v := path φ b t
    have hk : distSq u v ≤ 2 * (distSq u z + distSq v z) := by
      unfold distSq
      nlinarith [sq_nonneg (u.1+v.1-2*z.1),sq_nonneg (u.2+v.2-2*z.2)]
    exact (not_lt.mpr (hk.trans (by change distSq u z ≤ B at ha
                                    change distSq v z ≤ B at hb
                                    linarith))) hh

theorem chord (φ t : ℝ) (a b : Direction) :
    distSq (path φ a t) (path φ b t) = 2-2*cos ((rate a-rate b)*t) := by
  rw [show (rate a-rate b)*t = angle φ a t - angle φ b t by unfold angle; ring, cos_sub]
  simp only [distSq, path]
  linear_combination sin_sq_add_cos_sq (angle φ a t) + sin_sq_add_cos_sq (angle φ b t)

theorem robust_iff (φ t B : ℝ) :
    Resolves φ t B ↔ 4*B < 2-2*cos t ∧ 4*B < 4*(1-(cos t)^2) := by
  rw [separation]
  simp_rw [chord]
  have h : 2 - 2 * cos (2*t) = 4*(1-(cos t)^2) := by rw [cos_two_mul]; ring
  constructor
  · intro he
    constructor
    · simpa [rate] using he (some true) none (by decide)
    · rw [← h]
      have hh := he (some true) (some false) (by decide)
      norm_num [rate] at hh
      exact hh
  · rintro ⟨h₁,h₂⟩ a b hn
    rw [← h] at h₂
    have e : (-1:ℝ)-1 = -2 := by norm_num
    have f : (1:ℝ)-(-1) = 2 := by norm_num
    rcases a with _|(_|_) <;> rcases b with _|(_|_)
    · exact (hn rfl).elim
    · simpa only [rate, zero_sub, neg_neg, one_mul] using h₁
    · simpa only [rate, zero_sub, neg_mul, one_mul, cos_neg] using h₁
    · simpa only [rate, sub_zero, neg_mul, one_mul, cos_neg] using h₁
    · exact (hn rfl).elim
    · simpa only [rate, e, neg_mul, cos_neg] using h₂
    · simpa only [rate, sub_zero, one_mul] using h₁
    · simpa only [rate, f] using h₂
    · exact (hn rfl).elim

theorem best_sample (φ B : ℝ) : Resolves φ (2*π/3) B ↔ B < 3/4 := by
  have h : cos (2*π/3) = -1/2 := by
    rw [show 2*π/3 = π - π/3 by ring, cos_pi_sub, cos_pi_div_three]; ring
  rw [robust_iff, h]
  constructor
  · intro h; linarith
  · intro hb; constructor <;> linarith

theorem optimal_noise (φ B : ℝ) : (∃ t, Resolves φ t B) ↔ B < 3/4 := by
  refine ⟨?_,fun h => ⟨_,(best_sample φ B).mpr h⟩⟩
  rintro ⟨t,ht⟩
  obtain ⟨ha,hb⟩ := (robust_iff φ t B).mp ht
  rcases le_total (-1/2) (cos t) with h|h
  · linarith
  · nlinarith


end
end LeanMath.SideInfo
