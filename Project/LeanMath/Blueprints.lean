import LeanMath.Engine

/-!
Reusable algebraic identities for the probability graph library.
An Event stores rational rates. Independent draws and conditional rates
are modeling assumptions, not inferred properties of a sample space.
-/
namespace LeanMath.Blueprints
open LeanMath.Engine

theorem complement (a : Event) : a.fast + a.flip.fast = 1 := by
  change a.fast + (1 - a.fast) = 1
  ring

theorem intersection (a b : Event) :
    (a.both b).fast = a.fast * b.fast := rfl

theorem union (a b : Event) :
    (a.either b).fast = a.fast + b.fast - a.fast * b.fast := by
  simp only [Event.either]
  ring

theorem neither (a b : Event) :
    (a.either b).flip.fast = a.flip.fast * b.flip.fast := by
  simp only [Event.flip, Event.either]
  ring

theorem total (a b p : Event) :
    (a.blend b p).fast = p.fast * a.fast + (1 - p.fast) * b.fast := by
  simp only [Event.blend]
  ring

theorem posterior (p a b : Event) (h : 0 < p.fast*a.fast + (1-p.fast)*b.fast) :
    (p.posterior a b h).fast = p.fast*a.fast / (p.fast*a.fast + (1-p.fast)*b.fast) := by
  simp only [Event.posterior]
  rw [show b.fast + p.fast * (a.fast - b.fast) =
      p.fast * a.fast + (1 - p.fast) * b.fast by ring]

theorem wait (p : Event) (n : ℕ) :
    (p.flip.every n).fast = (1 - p.fast)^n := rfl

theorem atLeast (p : Event) (n : ℕ) :
    (p.anyOf n).fast = 1 - (1 - p.fast)^n := rfl

theorem firstWindow (p : Event) (m n : ℕ) :
    ((p.flip.every m).both (p.anyOf n)).fast =
      (1 - p.fast)^m - (1 - p.fast)^(m+n) := by
  simp only [Event.both, Event.anyOf, Event.every, Event.flip, pow_add]
  ring

theorem majority (p : Event) :
    ((p.either p).blend (p.both p) p).fast = 3 * p.fast^2 - 2 * p.fast^3 := by
  simp only [Event.blend, Event.either, Event.both]
  ring

theorem markov (p a b : Event) :
    (a.blend b (a.blend b p)).fast =
      b.fast + (a.fast - b.fast) * b.fast + (a.fast - b.fast)^2 * p.fast := by
  simp only [Event.blend]
  ring

theorem exclusive (a b : Event) :
    (b.flip.blend b a).fast = a.fast * (1 - b.fast) + (1 - a.fast) * b.fast := by
  simp only [Event.blend, Event.flip]
  ring

theorem agreement (a b : Event) :
    (b.blend b.flip a).fast + (b.flip.blend b a).fast = 1 := by
  simp only [Event.blend, Event.flip]
  ring

theorem parallelSeries (a b : Event) (m n : ℕ) :
    ((a.anyOf m).both (b.anyOf n)).fast =
      (1 - (1 - a.fast)^m) * (1 - (1 - b.fast)^n) := rfl

theorem seriesParallel (p : Event) (m n : ℕ) :
    ((p.every m).anyOf n).fast = 1 - (1 - p.fast^m)^n := rfl

end LeanMath.Blueprints
