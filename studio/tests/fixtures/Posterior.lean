import LeanMath.Engine

open LeanMath.Engine
namespace LeanMath.Generated
set_option maxHeartbeats 1500000
set_option maxRecDepth 4096

def g0 : Event := Event.atom (1/4 : ℚ) (by norm_num) (by norm_num)
def g1 : Event := Event.atom (4/5 : ℚ) (by norm_num) (by norm_num)
def g2 : Event := Event.atom (1/5 : ℚ) (by norm_num) (by norm_num)
def g3 : Event := Event.posterior g0 g1 g2 (by decide +kernel)
def output : Event := g3

theorem certificate :
    (output.spec = output.fast ∧ 0 ≤ output.fast ∧ output.fast ≤ 1) ∧
    output.fast = (4/7 : ℚ) := by
  exact ⟨Event.sound output, by decide +kernel⟩

#print axioms certificate
end LeanMath.Generated
