import LeanMath.Histories
import LeanMath.TwoSided

namespace LeanMath.Limits

open Histories TwoSided MeasureTheory Set
variable {S : Type} {F : S → S} {read : S → Bool} {init : ℝ → S}

def stream (F : S → S) (read : S → Bool) (x : S) (n : ℕ) : Bool := read (F^[n] x)

def tail (u : ℕ → Bool) (n : ℕ) := u (n+1)

theorem stream_record (F : S → S) (read : S → Bool) (x : S) (n : ℕ) :
    record tail (fun u => u 0) n (stream F read x) = record F read n x := by
  induction n generalizing x with
  | zero => rfl
  | succ n ih =>
    have eq : tail (stream F read x) = stream F read (F x) := by
      funext k
      exact congrArg read (Function.iterate_succ_apply F k x)
    rw [record, record, eq, ih]
    rfl

theorem null_stream (h : Realizes laplace F read init) (u : ℕ → Bool) :
    volume {r : ℝ | r ∈ Ico 0 1 ∧ stream F read (init r) = u} = 0 := by
  have model : Realizes laplace tail (fun v => v 0) (fun r => stream F read (init r)) := by
    intro w
    simp only [stream_record]
    exact h w
  exact null_fiber model u

/-- After a transient of length i, the observed bits repeat every k+1 steps. -/
def Loop (i k : ℕ) (u : ℕ → Bool) := ∀ n, i ≤ n → u (n + (k+1)) = u n

theorem periodic_extension (i k : ℕ) {u v : ℕ → Bool} (hu : Loop i k u) (hv : Loop i k v)
    (he : (fun j : Fin (i+k+1) => u j) = (fun j : Fin (i+k+1) => v j)) : u = v := by
  funext n
  induction n using Nat.strong_induction_on with
  | ind n ih =>
    by_cases hn : n < i+k+1
    · exact congrFun he ⟨n, hn⟩
    · have hm : i ≤ n - (k+1) := by omega
      have hn' : n - (k+1) + (k+1) = n := by omega
      exact calc
        u n = u (n - (k+1)) := by simpa only [hn'] using hu _ hm
        _ = v (n - (k+1)) := ih _ (by omega)
        _ = v n := by simpa only [hn'] using (hv _ hm).symm

theorem null_loops (h : Realizes laplace F read init) :
    volume {r : ℝ | r ∈ Ico 0 1 ∧ ∃ i k, Loop i k (stream F read (init r))} = 0 := by
  let bits := fun r => stream F read (init r)
  let A := fun i k (w : Fin (i+k+1) → Bool) =>
    {r : ℝ | r ∈ Ico 0 1 ∧ Loop i k (bits r) ∧ (fun j : Fin (i+k+1) => bits r j) = w}
  have hz (i k : ℕ) (w : Fin (i+k+1) → Bool) : volume (A i k w) = 0 := by
    by_cases he : (A i k w).Nonempty
    · obtain ⟨a,_,ha,hea⟩ := he
      apply measure_mono_null _ (null_stream h (bits a))
      rintro r ⟨hr,hb,heb⟩
      exact ⟨hr, periodic_extension i k hb ha (heb.trans hea.symm)⟩
    · simp [not_nonempty_iff_eq_empty.mp he]
  apply measure_mono_null _ (measure_iUnion_null fun i =>
    measure_iUnion_null fun k => measure_iUnion_null (hz i k))
  rintro r ⟨hr,i,k,hl⟩
  exact mem_iUnion.mpr ⟨i, mem_iUnion.mpr ⟨k, mem_iUnion.mpr ⟨_,hr,hl,rfl⟩⟩⟩

theorem no_revisits (h : Realizes laplace F read init) :
    volume {r : ℝ | r ∈ Ico 0 1 ∧ ¬ Function.Injective (fun n : ℕ => F^[n] (init r))} = 0 := by
  apply measure_mono_null _ (null_loops h)
  rintro r ⟨hr,hbad⟩
  unfold Function.Injective at hbad
  push Not at hbad
  obtain ⟨a,b,hab,hn⟩ := hbad
  wlog hlt : a < b generalizing a b
  · exact this b a hab.symm hn.symm (by omega)
  refine ⟨hr,a,b-a-1,?_⟩
  intro n hn
  unfold stream
  rw [show n + (b-a-1+1) = (n-a)+b by omega, Function.iterate_add_apply, ← hab,
    ← Function.iterate_add_apply, Nat.sub_add_cancel hn]

variable [MeasurableSpace S] [MeasurableSingletonClass S]

theorem incompatible (T : Evolution S) (h : Realizes laplace F read init)
    (hp : ∀ x, (T.atTime 1).row x = Measure.dirac (F x)) : ¬ Returns T := by
  intro hr
  obtain ⟨f,_,hc,hf⟩ := (return_iff T).mp hr
  have eq : F = f := by
    funext x
    have he := hp x
    rw [hf, Function.iterate_one] at he
    by_contra bad
    have e := congrArg (fun μ : Measure S => μ {f x}) he
    simp [Measure.dirac_apply' _ (measurableSet_singleton _), bad] at e
  subst f
  have hz := no_revisits h
  have bad : volume (Ico (0:ℝ) 1) = 0 := by
    apply measure_mono_null _ hz
    intro r hr'
    refine ⟨hr',fun hi => ?_⟩
    obtain ⟨n,hn,he⟩ := hc (init r)
    exact hn.ne' (hi (show F^[n] (init r) = F^[0] (init r) from he))
  simp at bad

noncomputable def clock : (ℝ × ℤ) ≃ᵐ (ℝ × ℤ) where
  toEquiv := tick
  measurable_toFun := measurable_fst.prodMk (measurable_snd.add measurable_const)
  measurable_invFun := measurable_fst.prodMk (measurable_snd.sub measurable_const)

noncomputable def clockEvolution : Evolution (ℝ × ℤ) where
  atTime n := pureLaw ⟨tick ^ n, by
    rw [Equiv.Perm.coe_pow]
    exact clock.measurable.iterate n, by
    rw [← Equiv.Perm.inv_def, ← inv_pow, Equiv.Perm.coe_pow]
    exact clock.symm.measurable.iterate n⟩
  zero _ := rfl
  compose m n x s _ := by
    simp only [pureLaw, MeasurableEquiv.coe_mk, integral_dirac]
    rw [Nat.add_comm, pow_add, Equiv.Perm.mul_apply]

theorem reversible_laplace :
    Realizes laplace clock (observe laplace) (fun r => (r,0)) ∧
      Approx (clockEvolution.atTime 1) ∧ ¬ Returns clockEvolution := by
  have h : Realizes laplace clock (observe laplace) (fun r => (r,0)) :=
    reversible_realization laplace
  have hp (x : ℝ × ℤ) : (clockEvolution.atTime 1).row x = Measure.dirac (clock x) := by
    simp [clockEvolution, pureLaw]
    rfl
  exact ⟨h, equivalence.mpr ⟨clock,hp⟩, incompatible clockEvolution h hp⟩

end LeanMath.Limits
