@echo off
setlocal
call "%~dp0tools\studio-env.cmd"
if not exist local\workspace\engine mkdir local\workspace\engine
tar.exe -cf - engine studio/lib/algorithm.ts studio/lib/circuit.ts Project/lakefile.toml Project/lake-manifest.json Project/lean-toolchain Project/LeanMath/Engine.lean Project/LeanMath/Blueprints.lean Project/LeanMath/References.lean Project/LeanMath/Histories.lean Project/LeanMath/Recovery.lean Project/LeanMath/TwoSided.lean Project/LeanMath/Limits.lean Project/LeanMath/Bell.lean Project/LeanMath/Gas.lean Project/LeanMath/Trials.lean Project/LeanMath/Vortex.lean Project/LeanMath/Sampling.lean Project/LeanMath/Pilot.lean Project/LeanMath/Foundations.lean Project/LeanMath/Kinetic.lean Project/LeanMath/Virial.lean Project/LeanMath/Readout.lean Project/LeanMath/Channels.lean Project/LeanMath/Instability.lean Project/LeanMath/Certainty.lean Project/LeanMath/Stopping.lean Project/LeanMath/Isolation.lean Project/LeanMath/SideInfo.lean Project/LeanMath/Horizon.lean | docker.exe build -t leanmath-engine:latest -f engine/Dockerfile -
if errorlevel 1 exit /b 1
docker.exe compose up -d --no-build --wait engine
exit /b %errorlevel%
