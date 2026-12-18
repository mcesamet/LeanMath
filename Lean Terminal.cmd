@echo off
setlocal
call "%~dp0tools\environment.cmd"
echo LeanMath  /  Local Lean 4 environment
lean --version
echo.
echo   lake build
echo   lake test
echo   lake env lean --run Main.lean exact 10 5 1 2
echo   lake env lean --run Main.lean tail 3 1 1 6
echo.
cmd.exe /d /k
