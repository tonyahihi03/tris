@echo off
setlocal EnableExtensions
REM ===========================================================================
REM LocalRDPKit Build Wrapper
REM ===========================================================================
REM
REM Modified from the RDPWrapKit build script (Apache License 2.0).
REM
REM 0. Checks that the two TermWrap DLLs are the official, unmodified files
REM 1. Compiles LocalRDPKitHelper.exe from src\LocalRDPKitHelper.cs (C# source)
REM 2. Compiles LocalRDPKit-Setup.exe from LocalRDPKit.iss (Inno Setup)
REM
REM Step 1 invokes csc.exe directly with the same compiler lookup order used by
REM the ISCC lookup below, so the build needs no script host.
REM
REM Usage:
REM   build.bat              full build (1-step)
REM   build.bat helperonly   only build LocalRDPKitHelper.exe
REM ===========================================================================

set ROOT=%~dp0
set HELPERONLY=0
if /i "%~1"=="helperonly" set HELPERONLY=1

echo.
echo === Step 0: Check the TermWrap files ===
call :CheckHash "%ROOT%third_party\termwrap_release\TermWrap.dll" 0d213d44a0fe0e6d174d81d7d986c29d306466f460e429b1b946d994f562a2d4
if errorlevel 1 exit /b 1
call :CheckHash "%ROOT%third_party\termwrap_release\Zydis.dll" afbdbaf38b8f2789731ab83700b1f4f0095056c3f073288cfe773a103ddbdf81
if errorlevel 1 exit /b 1

echo.
echo === Step 1: Build LocalRDPKitHelper.exe ===
if not exist "%ROOT%src\LocalRDPKitHelper.cs" (
    echo ERROR: src\LocalRDPKitHelper.cs not found in %ROOT%src
    exit /b 1
)
if not exist "%ROOT%output" mkdir "%ROOT%output"

set CSC_EXE=
if exist "%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" set CSC_EXE=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not defined CSC_EXE if exist "%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe" set CSC_EXE=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe
if not defined CSC_EXE if exist "C:\Program Files (x86)\Microsoft SDKs\Windows\v10.0A\bin\NETFX 4.8 Tools\csc.exe" set CSC_EXE=C:\Program Files (x86)\Microsoft SDKs\Windows\v10.0A\bin\NETFX 4.8 Tools\csc.exe
if not defined CSC_EXE if exist "C:\Program Files (x86)\Microsoft SDKs\Windows\v10.0A\bin\NETFX 4.7.2 Tools\csc.exe" set CSC_EXE=C:\Program Files (x86)\Microsoft SDKs\Windows\v10.0A\bin\NETFX 4.7.2 Tools\csc.exe
if not defined CSC_EXE if exist "C:\Program Files (x86)\Microsoft SDKs\Windows\v10.0A\bin\NETFX 4.6.2 Tools\csc.exe" set CSC_EXE=C:\Program Files (x86)\Microsoft SDKs\Windows\v10.0A\bin\NETFX 4.6.2 Tools\csc.exe
if not defined CSC_EXE for %%G in (csc.exe) do if not "%%~$PATH:G"=="" set CSC_EXE=%%~$PATH:G

if not defined CSC_EXE (
    echo ERROR: csc.exe not found.
    echo Looked in the .NET Framework 4.x runtime folder, the Windows SDK NETFX
    echo tools and PATH. Install .NET Framework 4.x or Visual Studio Build Tools.
    exit /b 1
)

echo Using: %CSC_EXE%
"%CSC_EXE%" /nologo /target:exe /optimize+ ^
    /reference:System.dll /reference:System.Security.dll /reference:System.Core.dll ^
    /out:"%ROOT%output\LocalRDPKitHelper.exe" "%ROOT%src\LocalRDPKitHelper.cs"
if errorlevel 1 (
    echo ERROR: LocalRDPKitHelper.exe build failed
    exit /b 1
)

REM Smoke test: the usage screen proves the new binary starts and its verb table
REM is wired up. It needs no privileges and writes nothing.
"%ROOT%output\LocalRDPKitHelper.exe" --help >nul 2>nul
if errorlevel 1 (
    echo ERROR: LocalRDPKitHelper.exe --help failed
    exit /b 1
)

if %HELPERONLY% equ 1 (
    echo.
    echo LocalRDPKitHelper.exe built successfully.
    exit /b 0
)

echo.
echo === Step 2: Compile Installer ===

REM Try to find ISCC.exe in common locations (prefer Inno Setup 7, fall back to 6)
set ISCC_EXE=
if exist "C:\Program Files\Inno Setup 7\ISCC.exe" set ISCC_EXE=C:\Program Files\Inno Setup 7\ISCC.exe
if not defined ISCC_EXE if exist "C:\Program Files (x86)\Inno Setup 7\ISCC.exe" set ISCC_EXE=C:\Program Files (x86)\Inno Setup 7\ISCC.exe
if not defined ISCC_EXE if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" set ISCC_EXE=C:\Program Files (x86)\Inno Setup 6\ISCC.exe
if not defined ISCC_EXE if exist "C:\Program Files\Inno Setup 6\ISCC.exe" set ISCC_EXE=C:\Program Files\Inno Setup 6\ISCC.exe
if not defined ISCC_EXE where ISCC.exe >nul 2>nul && set ISCC_EXE=ISCC.exe

if not defined ISCC_EXE (
    echo ERROR: Inno Setup compiler not found.
    echo Looked for Inno Setup 7 then Inno Setup 6.
    echo Install from https://jrsoftware.org/isdl.php
    exit /b 1
)

echo Using: %ISCC_EXE%
"%ISCC_EXE%" "%ROOT%LocalRDPKit.iss"
if errorlevel 1 (
    echo ERROR: Installer compilation failed
    exit /b 1
)

echo.
echo ========================================
echo  Build completed successfully!
echo ========================================
exit /b 0

REM CheckHash <file> <sha256>: stops the build when a file is not the expected one
:CheckHash
"%SystemRoot%\System32\certutil.exe" -hashfile "%~1" SHA256 | "%SystemRoot%\System32\findstr.exe" /i /c:"%~2" >nul
if errorlevel 1 (
    echo ERROR: %~1 is not the official file
    exit /b 1
)
echo OK: %~nx1
exit /b 0
