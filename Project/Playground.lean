import LeanMath
open LeanMath.Probability

-- Put the cursor on any #eval line. Edit its numbers to run another experiment.
-- Each answer is an exact fraction. "some" wraps a valid answer, "none" is undefined.

-- 1. What is the chance of exactly 5 heads in 10 fair flips?
#eval exactly 10 5 1 2                          -- some (63/256)
-- At least one six in three independent rolls
#eval atLeast 3 1 1 6                           -- some (91/216)

-- 2. Events, expectations and conditioning on a fair die
#eval die.prob (fun x => x % 2 == 0)            -- 1/2
#eval die.mean (fun x => x)                     -- 7/2
#eval die.given (· == 6) (fun x => x % 2 == 0)  -- some (1/3)
#eval die.given (· == 6) (· == 7)               -- none

-- 3. Model a bag with three red, two blue and one green marble.
def bag : Dist String := ⟨[("red", 3), ("blue", 2), ("green", 1)], by decide⟩
#eval bag.prob (· == "red")                      -- 1/2
#eval bag.given (· == "blue") (· != "red")       -- some (2/3)

-- 4. Build a new event using independent draws.
def twoDiceSum (target : Nat) : Option Rat := do
  let pair ← die.independent die
  return pair.prob (fun (x, y) => x + y == target)

#eval twoDiceSum 7                               -- some (1/6)
example : twoDiceSum 7 = some (1 / 6) := by decide +kernel

-- 5. Prove a bound for every target using the library's general theorem.
example (d : Dist Nat) (k : Nat) : d.prob (· == k) ≤ 1 :=
  (d.prob_bounds (· == k)).2
