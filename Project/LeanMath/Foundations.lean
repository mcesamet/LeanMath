import LeanMath.Pilot

/-! Histories are possible worlds. Predictability of a test is constancy
on the set of histories compatible with the information supplied. -/
namespace LeanMath.Foundations
open LeanMath.Pilot
noncomputable section

variable {H S Q : Type}

def Fixed (A : Set H) (state : H → S) : Prop :=
  ∀ u ∈ A, ∀ v ∈ A, state u = state v → u = v

def Settled (A : Set H) (state : H → S) (test : H → Prop) : Prop :=
  ∀ u ∈ A, ∀ v ∈ A, state u = state v → (test u ↔ test v)

def Separates (A : Set H) (tests : Q → H → Prop) : Prop :=
  ∀ u ∈ A, ∀ v ∈ A, (∀ q, tests q u ↔ tests q v) → u = v

theorem reverse_logic (A : Set H) (state : H → S) (tests : Q → H → Prop)
    (sep : Separates A tests) :
    Fixed A state ↔ ∀ q, Settled A state (tests q) := by
  constructor
  · intro hf q u hu v hv he
    rw [hf u hu v hv he]
  · intro ht u hu v hv he
    exact sep u hu v hv (fun q => ht q u hu v hv he)

theorem all_propositions (A : Set H) (state : H → S) :
    Fixed A state ↔ ∀ P : H → Prop, Settled A state P := by
  apply reverse_logic A state (fun P => P)
  intro u _ v _ h
  exact (h (fun w => u = w)).mp rfl

/-- Refining the state by the entire history is always deterministic.
This formal tautology supplies no physical mechanism. -/
theorem history_label (A : Set H) (state : H → S) : Fixed A (fun u => (state u,u)) :=
  fun _ _ _ _ he => congrArg Prod.snd he

abbrev Vec := ℂ × ℂ
abbrev Question := Submodule ℂ Vec
def line (p : Vec) : Question := Submodule.span ℂ {p}

/-- The yes-with-certainty tests for pure states see precisely their rays.
The zero vector is allowed algebraically but is not a physical state. -/
theorem ray_iff (p q : Vec) : (∀ s : Question, p ∈ s ↔ q ∈ s) ↔ line p = line q := by
  have contains (v : Vec) : v ∈ line v := Submodule.subset_span (by simp)
  have minimal (v : Vec) (s : Question) : line v ≤ s ↔ v ∈ s := by
    constructor
    · exact fun h => h (contains v)
    · exact fun h => Submodule.span_le.mpr (Set.singleton_subset_iff.mpr h)
  constructor
  · intro h
    exact le_antisymm ((minimal p _).mpr ((h _).mpr (contains q)))
      ((minimal q _).mpr ((h _).mp (contains p)))
  · intro h s
    rw [← minimal, ← minimal q, h]

theorem quantum_tests (A : Set H) (state : H → S) (ψ : H → Vec) :
    (∀ s : Question, Settled A state (fun u => ψ u ∈ s)) ↔
    ∀ u ∈ A, ∀ v ∈ A, state u = state v → line (ψ u) = line (ψ v) := by
  exact ⟨fun h u hu v hv he => (ray_iff _ _).mp (fun s => h s u hu v hv he),
    fun h s u hu v hv he => (ray_iff _ _).mpr (h u hu v hv he) s⟩

theorem nondistributive :
    ∃ p q r : Question, p ⊓ (q ⊔ r) ≠ (p ⊓ q) ⊔ (p ⊓ r) := by
  let a : Vec := (1,0)
  let b : Vec := (0,1)
  let c : Vec := (1,1)
  refine ⟨line c,line a,line b,?_⟩
  intro eq
  have mem (v : Vec) : v ∈ line v := Submodule.subset_span (by simp)
  have hc : c ∈ line c ⊓ (line a ⊔ line b) :=
    Submodule.mem_inf.mpr ⟨mem c,Submodule.mem_sup.mpr ⟨a, mem a, b, mem b, by simp [a,b,c]⟩⟩
  rw [eq] at hc
  obtain ⟨u,hu,v,hv,he⟩ := Submodule.mem_sup.mp hc
  obtain ⟨s,hs⟩ := Submodule.mem_span_singleton.mp (Submodule.mem_inf.mp hu).2
  obtain ⟨t,ht⟩ := Submodule.mem_span_singleton.mp (Submodule.mem_inf.mp hv).1
  obtain ⟨z,hz⟩ := Submodule.mem_span_singleton.mp (Submodule.mem_inf.mp hv).2
  have hv₁ := congrArg Prod.fst (ht.trans hz.symm)
  simp [b,c] at hv₁
  rw [← hs, ← ht, hv₁] at he
  have hh := congrArg Prod.snd he
  simp [a,c] at hh

/-- A single history and a pair of alternatives can agree on every sample.
Even the entire shared wave function is identical. The tag 'present'
contains that wave and the full position at time zero. -/
def wave : ℝ → ℝ → ℝ → ℂ := fun t x y =>
  (Vortex.waveR t x y : ℂ) + Complex.I * Vortex.waveI t x y

def present (u : Path) := (wave,u 0)

/-- Compare two laws of admissibility. Both match the same fixed data.
The alternative branches relax individual guidance to a mean constraint. -/
theorem opposite_verdicts (p : ℝ × ℝ) (hp : 0 < norm2 p) (D : Set ℝ) (start : 0 ∈ D)
    (hd : ¬Dense D) (δ : ℝ) (hδ : 0 < δ) :
    ∃ u v w z, Fits p D δ u v w z ∧
    Fixed {orbit p 0} present ∧ ¬ Fixed {u,v} present ∧
    (∀ P : (ℝ → ℝ → ℝ → ℂ) → Prop, Settled {u,v} present (fun _ => P wave)) ∧
    ∃ P : Path → Prop, ¬ Settled {u,v} present P := by
  obtain ⟨u,v,w,z,h,ne⟩ := indistinguishable p hp D hd δ hδ
  have he : present u = present v := by
    unfold present
    rw [(h.sample 0 start).1,(h.sample 0 start).2.1]
  have no : ¬ Fixed {u,v} present := fun hz => ne (hz u (by simp) v (by simp) he)
  refine ⟨u,v,w,z,h,?_,no,fun _ _ _ _ _ _ => Iff.rfl,?_⟩
  · intro a ha b hb _
    exact (Set.mem_singleton_iff.mp ha).trans (Set.mem_singleton_iff.mp hb).symm
  · exact not_forall.mp (mt (all_propositions _ _).mpr no)

/-- The physical guidance law itself always fits the observational constraints,
so identifiability is never an empty-class implication. -/
theorem baseline (p : ℝ × ℝ) (hp : 0 < norm2 p) (D : Set ℝ)
    (δ : ℝ) (hδ : 0 ≤ δ) :
    Fits p D δ (orbit p 0) (orbit p 0) (fun _ => 1/norm2 p) (fun _ => 1/norm2 p) := by
  have h := guided_spin (orbit_guided p hp 0) 0
  rw [show orbit p 0 0 = p by simp [orbit,rotate]] at h
  refine ⟨h,h,⟨continuous_const, continuous_const⟩, fun _ _ => ⟨rfl,rfl,rfl,rfl⟩,?_,?_⟩
  · intro t
    ring
  · intro t
    convert hδ using 1
    ring

theorem reverse_verdict (p : ℝ × ℝ) (hp : 0 < norm2 p) (D : Set ℝ) (start : 0 ∈ D)
    (δ : ℝ) (hδ : 0 ≤ δ) :
    (∀ u v w z, Fits p D δ u v w z → Fixed {u,v} present) ↔ Dense D ∨ δ = 0 := by
  rw [← identifiability p hp D start δ hδ]
  constructor
  · intro h u v w z hf
    apply h u v w z hf u (by simp) v (by simp)
    unfold present
    rw [(hf.sample 0 start).1,(hf.sample 0 start).2.1]
  · intro h u v w z hf
    rw [h u v w z hf]
    intro x hx y hy _
    simp at hx hy
    exact hx.trans hy.symm

/-- Even observing all real times except a single interval leaves ambiguity. -/
theorem missing_interval (δ : ℝ) (hδ : 0 < δ) :
    ∃ u v w z, Fits (1,0) {t | t ≤ 0 ∨ 1 ≤ t} δ u v w z ∧ ¬ Fixed {u,v} present := by
  have hd : ¬Dense {t : ℝ | t ≤ 0 ∨ 1 ≤ t} := by
    intro h
    obtain ⟨x,hx,l,r⟩ := h.exists_between (zero_lt_one : (0:ℝ)<1)
    exact hx.elim (not_le.mpr l) (not_le.mpr r)
  obtain ⟨u,v,w,z,h,_,b,_⟩ := opposite_verdicts (1,0)
    (by norm_num [norm2,Vortex.radius]) _ (Or.inl le_rfl) hd δ hδ
  exact ⟨u,v,w,z,h,b⟩

end
end LeanMath.Foundations
