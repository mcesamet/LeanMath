# Probability in Lean 4

Start with [Playground.lean](Playground.lean). Put the cursor on a `#eval` line to inspect its result in Lean Infoview. Lean may display `(63 : Rat)/256` for the fraction 63/256. The type `Rat` represents exact rational numbers.

## First experiment

For ten independent fair coin flips, how likely are exactly five heads? How likely are five or more?

```lean
import LeanMath
open LeanMath.Probability

#eval exactly 10 5 1 2   -- 63/256
#eval atLeast 10 5 1 2   -- 319/512
```

The four arguments give the number of trials, the success count or threshold, then the numerator and denominator of the success probability. The binomial model assumes independent trials with a common probability. It builds a row of weights for each trial, using quadratic time in arithmetic operations and linear space in table entries. Large inputs can be slow.

## Model a finite distribution

A row pairs an outcome with a nonnegative integer weight. Duplicate outcomes contribute their combined weight. The total must be positive. Rational weights can be scaled to integers by multiplying by a common denominator.

```lean
def colors : Dist String := ⟨[("red", 3), ("blue", 2), ("green", 1)], by decide⟩
#eval colors.prob (· == "red")                  -- 1/2
#eval colors.given (· == "blue") (· != "red")   -- 2/3
```

| Function | Purpose |
| --- | --- |
| `weighted rows` | Validate a table supplied at runtime |
| `d.prob event` | Sum event weights and divide by total weight |
| `d.given event evidence` | Compute conditional probability |
| `d.mean score` | Compute the expected value of a rational score |
| `d.independent other` | Form all pairs of outcomes with product weights |
| `binomial n a b` | Construct the whole success-count distribution |
| `exactly n k a b` | Compute the probability of exactly k successes |
| `atLeast n k a b` | Compute the probability of k or more successes |

`some` contains a valid answer. `none` signals invalid weights, invalid probability parameters or zero-mass evidence. Valid parameters satisfy 0 ≤ a ≤ b and b > 0. An impossible event under a valid model has probability zero. When drawing without replacement, update the weights after each draw. The independent product assumes unchanged probabilities.

## Add an algorithm

1. Create `LeanMath/MyModel.lean`. Begin with `import LeanMath.Probability` and `open LeanMath.Probability`.
2. Define a function. Try a small `#eval` and add an `example` or theorem that fixes the expected behavior.
3. Add `import LeanMath.MyModel` to `LeanMath.lean`. Build with Ctrl+Shift+B, then try the function in the playground.
4. Add numerical checks to `Tests.lean` and run **Check Project.cmd** from the parent folder.

[Probability.lean](LeanMath/Probability.lean) proves the event/complement partition, normalization and probability bounds for all valid finite tables. The binomial recurrence has numerical tests against full enumeration for up to seven trials. Its general correctness is not formally proved.

## Commands

Run these from **Lean Terminal.cmd** or the integrated terminal of **Open LeanMath.cmd**.

```bat
lake build
lake test
lake env lean Playground.lean
lake env lean --run Main.lean exact 10 5 1 2
lake env lean --run Main.lean tail 3 1 1 6
```

**Build Native.cmd** compiles and tests a Windows executable. It temporarily assigns a free drive letter to the tools directory so Clang can resolve the OneDrive path, then releases it. Let the build finish. From the project directory, run `.lake\build\bin\algorithms.exe tail 3 1 1 6` to get 91/216. Rebuild after source changes. The executable also accepts `gcd A B`, `powmod BASE EXP MOD` and `sum N`.

## Local setup

The launchers select the bundled Lean 4.37.0 and Lake. The portable VS Code profile and extensions live in `tools\editor\data` under LeanMath. Project build files are under `Project\.lake`. Temporary files and caches use `local`. Keep the launchers and tools together. Mathlib v4.37.0 is installed and pinned. Open MathlibCheck.lean to see the full import and a probability proof. Use LeanMath.Probability.Dist to distinguish the local distribution from Mathlib's metric space class. The standalone algorithms still use the lightweight standard library. Editor and extension auto-updates are disabled in this portable profile. The local compiler is pinned, so changing `lean-toolchain` alone does not upgrade it.
