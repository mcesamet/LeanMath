@echo off
setlocal
call "%~dp0tools\environment.cmd"
rem Clang needs a path that Windows can expand even on a redirected Desktop.
set "buildDrive="
for %%D in (Z Y X W V U T S R Q P O N M L K J I H G F E D) do if not defined buildDrive if not exist "%%D:\" (
    subst.exe %%D: "%LEANMATH%\tools" >nul 2>&1 && set "buildDrive=%%D:"
)
if not defined buildDrive (
    echo Could not create a temporary build path. Check Project.cmd still works.
    if /i not "%~1"=="--quiet" pause
    exit /b 1
)
set "LEAN_SYSROOT=%buildDrive%\lean-4.37.0-windows"
set "LAKE_HOME=%LEAN_SYSROOT%"
set "PATH=%LEAN_SYSROOT%\bin;%PATH%"
lake build algorithms checks && ".lake\build\bin\checks.exe" && ".lake\build\bin\algorithms.exe"
set "result=%errorlevel%"
subst.exe %buildDrive% /D
if errorlevel 1 echo Could not release the temporary mapping %buildDrive%
if "%result%"=="0" echo Built Project\.lake\build\bin\algorithms.exe
if /i not "%~1"=="--quiet" pause
exit /b %result%
