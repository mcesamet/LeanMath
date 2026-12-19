import LeanMath.Engine

open LeanMath.Engine
namespace LeanMath.Generated
set_option maxHeartbeats 1500000
set_option maxRecDepth 4096

def g0 : Event := Event.atom (1/4 : ℚ) (by norm_num) (by norm_num)
theorem check_g0 :
    (g0.spec = g0.fast ∧ 0 ≤ g0.fast ∧ g0.fast ≤ 1) ∧
    g0.fast = (1/4 : ℚ) := by
  exact ⟨Event.sound g0, by decide +kernel⟩
#print axioms check_g0
def g1 : Event := Event.atom (4/5 : ℚ) (by norm_num) (by norm_num)
theorem check_g1 :
    (g1.spec = g1.fast ∧ 0 ≤ g1.fast ∧ g1.fast ≤ 1) ∧
    g1.fast = (4/5 : ℚ) := by
  exact ⟨Event.sound g1, by decide +kernel⟩
#print axioms check_g1
def g2 : Event := Event.atom (1/5 : ℚ) (by norm_num) (by norm_num)
theorem check_g2 :
    (g2.spec = g2.fast ∧ 0 ≤ g2.fast ∧ g2.fast ≤ 1) ∧
    g2.fast = (1/5 : ℚ) := by
  exact ⟨Event.sound g2, by decide +kernel⟩
#print axioms check_g2
def g3 : Event := Event.posterior g0 g1 g2 (by decide +kernel)
theorem check_g3 :
    (g3.spec = g3.fast ∧ 0 ≤ g3.fast ∧ g3.fast ≤ 1) ∧
    g3.fast = (4/7 : ℚ) := by
  exact ⟨Event.sound g3, by decide +kernel⟩
#print axioms check_g3
def output : Event := g3

theorem certificate :
    (output.spec = output.fast ∧ 0 ≤ output.fast ∧ output.fast ≤ 1) ∧
    output.fast = (4/7 : ℚ) := by
  exact ⟨Event.sound output, by decide +kernel⟩

#print axioms certificate
end LeanMath.Generated
