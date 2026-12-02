@echo off
rem Removes Muse Boards for InDesign. Your documents are not changed: items Muse added stay in them like any other frame.
setlocal EnableExtensions
title Remove Muse Boards for InDesign

set "DEST=%APPDATA%\Adobe\CEP\extensions\com.muse.moodboard"
set "SUPPORT=%APPDATA%\Muse"
set "NOTE=%SUPPORT%\debug-switch-set-by-muse.txt"
set "KEEP="
set "VERS="

if not exist "%DEST%" goto :noext
rmdir /S /Q "%DEST%"
echo Removed Muse from InDesign: "%DEST%"
goto :afterext
:noext
echo Muse was not installed in this Windows account.
:afterext
echo.

if not exist "%NOTE%" goto :noversions
for /f "usebackq delims=" %%N in ("%NOTE%") do call set "VERS=%%VERS%% %%N"
:noversions
if defined VERS goto :ask

echo InDesign's developer setting (PlayerDebugMode) was not switched on by this installer, or an older version of it did it,
echo so it is left alone. To switch it off yourself, open Command Prompt and run these four lines:
echo   reg delete "HKCU\Software\Adobe\CSXS.9" /v PlayerDebugMode /f
echo   reg delete "HKCU\Software\Adobe\CSXS.10" /v PlayerDebugMode /f
echo   reg delete "HKCU\Software\Adobe\CSXS.11" /v PlayerDebugMode /f
echo   reg delete "HKCU\Software\Adobe\CSXS.12" /v PlayerDebugMode /f
goto :tidy

:ask
echo The Muse installer switched on InDesign's developer setting for extensions (PlayerDebugMode, CSXS%VERS%).
echo It was off before. Switching it back off returns InDesign to loading only Adobe-signed extensions.
set "ANS="
set /p "ANS=Switch it back off? Answer n if other extensions you use need it. [Y/n] "
if /I "%ANS%"=="n" goto :keep
if /I "%ANS%"=="no" goto :keep
for %%N in (%VERS%) do reg delete "HKCU\Software\Adobe\CSXS.%%N" /v PlayerDebugMode /f >nul 2>nul
echo Switched off.
goto :tidy

:keep
echo Left it on.
set "KEEP=1"

:tidy
if exist "%SUPPORT%\tmp" rmdir /S /Q "%SUPPORT%\tmp"
if not defined KEEP del "%NOTE%" >nul 2>nul
rmdir "%SUPPORT%" >nul 2>nul
echo.
echo Close and reopen InDesign to finish.
echo.
pause
endlocal
