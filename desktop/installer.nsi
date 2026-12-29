; The Windows setup file. It installs for the current user, so it needs no administrator password.
Unicode true
SetCompressor /SOLID lzma
!include MUI2.nsh
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Repboard"
Name "Repboard"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Repboard"
InstallDirRegKey HKCU "Software\Repboard" "Dir"
!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Repboard.exe"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section
  ; An open copy would keep its files locked.
  nsExec::Exec 'taskkill /IM Repboard.exe'
  Sleep 1200
  SetOutPath "$INSTDIR"
  File /r "${APP}/*"
  WriteUninstaller "$INSTDIR\Uninstall Repboard.exe"
  CreateShortcut "$SMPROGRAMS\Repboard.lnk" "$INSTDIR\Repboard.exe"
  CreateShortcut "$DESKTOP\Repboard.lnk" "$INSTDIR\Repboard.exe"
  WriteRegStr HKCU "Software\Repboard" "Dir" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Repboard"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Repboard.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall Repboard.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

; Workouts live in the user's app data folder and stay, so installing again brings them back.
; Only installed files are removed, because the folder can be one the user picked.
Section Uninstall
  nsExec::Exec 'taskkill /IM Repboard.exe'
  Sleep 1200
  !include "${REMOVE}"
  Delete "$INSTDIR\Uninstall Repboard.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\Repboard.lnk"
  Delete "$DESKTOP\Repboard.lnk"
  DeleteRegKey HKCU "${KEY}"
  DeleteRegKey HKCU "Software\Repboard"
SectionEnd
