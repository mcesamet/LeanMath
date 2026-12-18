import Mathlib
import LeanMath.Probability

-- Mathlib also defines Dist for metric spaces, so qualify the local distribution.
example (d : LeanMath.Probability.Dist ℕ) (event : ℕ → Bool) :
    d.prob event + d.prob event ≤ 2 := by
  have h := (d.prob_bounds event).2
  linarith

#check ProbabilityTheory.IndepFun
#check MeasureTheory.IsProbabilityMeasure