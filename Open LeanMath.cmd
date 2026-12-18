@echo off
setlocal
call "%~dp0tools\environment.cmd"
if not exist ".lake\build\lib\lean\LeanMath.olean" (
  lake build
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
start "" "%LEANMATH%\tools\editor\Code.exe" --new-window "%LEANMATH%\Project" "%LEANMATH%\Project\Playground.lean"
