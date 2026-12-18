@echo off
setlocal
call "%~dp0tools\environment.cmd"
echo Testing the proof engine and Mathlib. The first run may take several minutes.
lake build LeanMath LeanMath.Engine && lake env lean MathlibCheck.lean
set "result=%errorlevel%"
if "%result%"=="0" echo Mathlib proof passed.
if /i not "%~1"=="--quiet" pause
exit /b %result%
