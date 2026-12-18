import Std

/-! Exact finite probability using integer weights and rational arithmetic. -/
namespace LeanMath.Probability

variable {α β : Type}

/-- Sum the weights of all outcomes satisfying an event. Repeated labels add. -/
def mass (event : α → Bool) : List (α × Nat) → Nat
  | [] => 0
  | (x, w) :: rest => (if event x then w else 0) + mass event rest

def total (xs : List (α × Nat)) : Nat := mass (fun _ => true) xs

/-- A table with a positive normalizing constant. -/
structure Dist (α : Type) where
  rows : List (α × Nat)
  positive : 0 < total rows

def weighted (xs : List (α × Nat)) : Option (Dist α) :=
  if h : 0 < total xs then some ⟨xs, h⟩ else none

def Dist.prob (d : Dist α) (event : α → Bool) : Rat :=
  (mass event d.rows : Rat) / (total d.rows : Rat)

/-- P(event | evidence). Zero-probability evidence gives none. -/
def Dist.given (d : Dist α) (event evidence : α → Bool) : Option Rat :=
  let denom := mass evidence d.rows
  if denom = 0 then none
  else some ((mass (fun x => event x && evidence x) d.rows : Rat) / (denom : Rat))

def Dist.mean (d : Dist α) (value : α → Rat) : Rat :=
  let s := d.rows.foldl (fun acc row => acc + value row.1 * (row.2 : Rat)) (0 : Rat)
  s / (total d.rows : Rat)

/-- Event and complement partition all weight. -/
theorem mass_partition (event : α → Bool) (xs : List (α × Nat)) :
    mass event xs + mass (fun x => !(event x)) xs = total xs := by
  unfold total
  induction xs with
  | nil => rfl
  | cons row rest ih =>
    rcases row with ⟨x, w⟩
    cases h : event x <;> simp only [mass, h, Bool.not_true, Bool.not_false,
      Bool.false_eq_true, ↓reduceIte] <;> omega

theorem Dist.prob_certain (d : Dist α) : d.prob (fun _ => true) = 1 := by
  have hn : (total d.rows : Rat) ≠ 0 := by
    exact fun h => Nat.ne_of_gt d.positive (Rat.natCast_eq_zero_iff.mp h)
  exact Rat.mul_inv_cancel _ hn

theorem Dist.prob_bounds (d : Dist α) (event : α → Bool) :
    0 ≤ d.prob event ∧ d.prob event ≤ 1 := by
  have hp : 0 < (total d.rows : Rat) := Rat.natCast_pos.mpr d.positive
  have hn : (total d.rows : Rat) ≠ 0 :=
    fun h => Nat.ne_of_gt d.positive (Rat.natCast_eq_zero_iff.mp h)
  have hm : mass event d.rows ≤ total d.rows := by
    have := mass_partition event d.rows
    omega
  unfold Dist.prob
  constructor
  · apply Rat.le_of_mul_le_mul_right _ hp
    rw [Rat.zero_mul, Rat.div_mul_cancel hn]
    exact Rat.natCast_nonneg
  · apply Rat.le_of_mul_le_mul_right _ hp
    rw [Rat.one_mul, Rat.div_mul_cancel hn]
    exact Rat.natCast_le_natCast.mpr hm

/-- Combine independent draws. Each pair gets the product of its weights. -/
def Dist.independent (a : Dist α) (b : Dist β) : Option (Dist (α × β)) :=
  weighted (a.rows.flatMap fun (x, u) => b.rows.map fun (y, v) => ((x, y), u * v))

def die : Dist Nat := ⟨[(1,1), (2,1), (3,1), (4,1), (5,1), (6,1)], by decide⟩

/-- To finish with k successes, either stay at k after a failure or
advance from k-1 after a success. Zero padding handles both ends. -/
def nextRow (yes no : Nat) (row : List Nat) : List Nat :=
  List.zipWith (fun a b => a * no + b * yes) (row ++ [0]) (0 :: row)

/-- Count successes in n independent trials with success probability a/b.
Dynamic programming uses O(n²) arithmetic operations and O(n) table entries.
Invalid probabilities return none, including a zero denominator. -/
def binomial (n a b : Nat) : Option (Dist Nat) :=
  if b = 0 || a > b then none
  else
    let row := (List.range n).foldl (fun r _ => nextRow a (b - a) r) [1]
    weighted (row.zipIdx.map fun (w, k) => (k, w))

def exactly (n k a b : Nat) : Option Rat := do
  let d ← binomial n a b
  return d.prob (· == k)

def atLeast (n k a b : Nat) : Option Rat := do
  let d ← binomial n a b
  return d.prob (fun x => decide (k ≤ x))

end LeanMath.Probability
