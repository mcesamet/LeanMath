# Certifying a non-Gaussian quantum profile from moment curvature

[Read the seven-page research draft](curvature.pdf) · [LeanMath References](../../docs/references.md) · [Rebuild the paper](render.py)

This is an AI-assisted mathematical physics draft for private review. Publication priority and experimental applicability are open. The formal results concern specified mathematical models. They do not decide universal determinism.

## Map from the paper to the formal development

| Result | Source | Main declarations |
| --- | --- | --- |
| Proposition 1, sharp local kinetic bound in any finite dimension | [Channels](../../Project/LeanMath/Channels.lean) | `directional`, `bound`, `gap`, `spread`, `rigidity`, `mean_alone`, `sharp` |
| Equations (18) and (19), exact scalar criterion and normalized free-particle example | [Channels](../../Project/LeanMath/Channels.lean) | `scalar_cap_iff`, `mode_space`, `mode_free`, `mode_data`, `free_violation`, `ring_period`, `ring_counterexample` |
| Theorem 1, finite windows and endpoint correction | [Virial](../../Project/LeanMath/Virial.lean) | `Solution`, `momentum`, `acceleration`, `physical_window` |
| Theorem 2, calibration for the rational target | [Readout](../../Project/LeanMath/Readout.lean) | `certify`, `calibration`, `calibrated_score`, `readout_iff`, `lower_bound` |
| Theorem 3, orthogonal near-minimizers | [Instability](../../Project/LeanMath/Instability.lean) | `orthogonal`, `ratio`, `arbitrarily_small` |
| Comparison with a two-branch oscillator | [Kinetic](../../Project/LeanMath/Kinetic.lean) | See the final equivalence and its speed hypothesis |

The curvature readout is a limit of integrals of the density acceleration. Treating it as the derivative of an improper integral needs further justification. The instability estimate is for test amplitudes on every symmetric window with half-width at least the packet scale. Applying it to a dynamical preparation requires a separate existence and boundary argument. The constant 99 is sufficient. Sharpness is claimed only for the velocity spread coefficient.

## Reproduction

With the pinned Lean toolchain and Mathlib available, run from the repository root.

```sh
cd Project
lake build LeanMath.Channels LeanMath.Instability LeanMath.Kinetic
```

For the full installed-worker audit, follow the [References checks](../../docs/references.md). The worker builds and audits the fixed library. With the studio running, open [the curvature reference](http://127.0.0.1:3210/?reference=curvature), [the ring example](http://127.0.0.1:3210/?reference=free-ring) or [the kinetic bound](http://127.0.0.1:3210/?reference=channel-gap).

The PDF was built with Python 3.12.10, ReportLab 5.1.3, Matplotlib 3.11.2 and pypdf 7.4.2. To rebuild it in PowerShell from the repo root with these packages installed under `local/paper-tools`, run

```powershell
$env:PYTHONPATH = "$PWD\local\paper-tools"
$env:MPLCONFIGDIR = "$PWD\local\mpl"
python -B research/curvature/render.py
```

The renderer draws the analytic figure directly, checks page layout bounds, and tests page count, link count and text extraction. Figures, scientific interpretation, prose and bibliography remain outside Lean's proof checks.
