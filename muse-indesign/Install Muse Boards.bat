@echo off
rem Installs Muse Boards for InDesign for your Windows user and lets InDesign load it.
rem Double-click this file. Only your own user folder and your own user settings are changed.
setlocal EnableExtensions
title Install Muse Boards for InDesign

set "HERE=%~dp0"
set "EXTS=%APPDATA%\Adobe\CEP\extensions"
set "DEST=%EXTS%\com.muse.moodboard"
set "SUPPORT=%APPDATA%\Muse"
set "NOTE=%SUPPORT%\debug-switch-set-by-muse.txt"

if exist "%HERE%Muse\CSXS\manifest.xml" goto :found
echo The Muse folder was not found next to this file.
echo.
echo If you opened this from inside the zip file, close it, right-click the zip file,
echo choose "Extract All...", and run this file again from the extracted folder.
goto :done

:found
tasklist /FI "IMAGENAME eq InDesign.exe" 2>nul | find /I "InDesign.exe" >nul
if errorlevel 1 goto :copy
echo InDesign is open right now. Your work is not touched, but InDesign must be closed and reopened before Muse Boards appears.
echo.

:copy
if not exist "%EXTS%" mkdir "%EXTS%"
if exist "%DEST%" rmdir /S /Q "%DEST%"
xcopy "%HERE%Muse" "%DEST%" /E /I /Y /Q >nul
if errorlevel 1 goto :copyfail
echo Copied Muse to: "%DEST%"
goto :switch

:copyfail
echo Could not copy Muse to: "%DEST%"
goto :done

:switch
rem InDesign only loads an extension that Adobe has not signed when this developer setting is on.
rem The number depends on the InDesign version, and 9 to 12 covers InDesign 2019 to 2025.
rem Only the ones that were off get switched, and each one is noted in a small file,
rem so the uninstaller can put things back exactly as they were.
if not exist "%SUPPORT%" mkdir "%SUPPORT%"
if not exist "%NOTE%" type nul > "%NOTE%"
for %%V in (9 10 11 12) do call :setkey %%V
echo Turned on the setting that lets InDesign load extensions that are not Adobe-signed (PlayerDebugMode = 1).
echo.
echo Next: close InDesign completely, reopen it, then choose  Window ^> Extensions (Legacy) ^> Muse.
goto :done

:setkey
set "CUR="
for /f "tokens=3" %%A in ('reg query "HKCU\Software\Adobe\CSXS.%1" /v PlayerDebugMode 2^>nul ^| find /I "PlayerDebugMode"') do set "CUR=%%A"
if "%CUR%"=="1" goto :eof
if "%CUR%"=="0x1" goto :eof
reg add "HKCU\Software\Adobe\CSXS.%1" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul 2>nul
if errorlevel 1 goto :eof
findstr /X /C:"%1" "%NOTE%" >nul 2>nul
if not errorlevel 1 goto :eof
>>"%NOTE%" echo %1
goto :eof

:done
echo.
pause
endlocal
