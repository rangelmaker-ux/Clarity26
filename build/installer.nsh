; Instalador/upgrade no estilo "sistema" do Clareza: telas pretas com glitch, música contínua.

!include nsDialogs.nsh

!define MUI_BGCOLOR 000000
!define MUI_TEXTCOLOR C9BDFF
!define MUI_WELCOMEPAGE_TITLE "SISTEMA: INSTALAÇÃO"
!define MUI_WELCOMEPAGE_TEXT "O sistema vai ser instalado neste computador.$\r$\n$\r$\nDaqui para a frente, só depende de você.$\r$\n$\r$\nClique em Avançar para começar."

!ifndef BUILD_UNINSTALLER
Var clzUpgrade
Var clzDlg
Var clzLabel
Var clzSub
Var clzT1
Var clzT2
Var clzG1

Function clzBuild
  nsDialogs::Create 1018
  Pop $clzDlg
  ${If} $clzDlg == error
    Abort
  ${EndIf}
  SetCtlColors $clzDlg "" 0x000000

  GetDlgItem $0 $HWNDPARENT 1018
  SetCtlColors $0 "" 0x000000
  GetDlgItem $0 $HWNDPARENT 3
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:SIM"
  GetDlgItem $0 $HWNDPARENT 2
  SendMessage $0 ${WM_SETTEXT} 0 "STR:NÃO"

  ${NSD_CreateLabel} 6% 14% 88% 34% $clzT1
  Pop $clzLabel
  CreateFont $1 "Consolas" 17 700
  SendMessage $clzLabel ${WM_SETFONT} $1 0
  SetCtlColors $clzLabel 0xC9BDFF 0x000000

  ${NSD_CreateLabel} 6% 54% 88% 34% $clzT2
  Pop $clzSub
  CreateFont $2 "Consolas" 11 400
  SendMessage $clzSub ${WM_SETFONT} $2 0
  SetCtlColors $clzSub 0x8F83C9 0x000000

  ${NSD_CreateTimer} clzTick 110
  nsDialogs::Show
FunctionEnd

Function clzTick
  Push $0
  Push $1
  System::Call 'kernel32::GetTickCount()i.r0'
  IntOp $1 $0 % 9
  ${If} $1 == 0
    SetCtlColors $clzLabel 0xF472B6 0x000000
    ${NSD_SetText} $clzLabel $clzG1
  ${ElseIf} $1 == 1
    SetCtlColors $clzLabel 0xFFFFFF 0x000000
    ${NSD_SetText} $clzLabel $clzT1
  ${ElseIf} $1 == 2
    SetCtlColors $clzLabel 0x7C9CFF 0x000000
  ${Else}
    SetCtlColors $clzLabel 0xC9BDFF 0x000000
  ${EndIf}
  IntOp $1 $0 % 23
  ${If} $1 == 0
    ShowWindow $clzLabel ${SW_HIDE}
  ${Else}
    ShowWindow $clzLabel ${SW_SHOW}
  ${EndIf}
  Pop $1
  Pop $0
FunctionEnd

Function clzPage1
  ${If} $clzUpgrade == "1"
    StrCpy $clzT1 "UPGRADE DO SISTEMA DETECTADO"
    StrCpy $clzG1 "UP#RAD3 D0 S1ST3MA D#T3CTAD0"
    StrCpy $clzT2 "Seus dados, metas e pontos serão mantidos.$\r$\n$\r$\nIniciar o upgrade?"
  ${Else}
    StrCpy $clzT1 "VOCÊ TEM CERTEZA DISSO?"
    StrCpy $clzG1 "V0C# T3M C#RT3ZA D1SS0?"
    StrCpy $clzT2 ""
  ${EndIf}
  Call clzBuild
FunctionEnd

Function clzPage2
  ${If} $clzUpgrade == "1"
    Abort
  ${EndIf}
  StrCpy $clzT1 "TUDO O QUE VOCÊ TENTOU ATÉ HOJE E NÃO CONSEGUIU SERÁ REALIZADO."
  StrCpy $clzG1 "TUD# O QU# V0C# T3NT0U AT# H0J3 3 N#O C0NS3GU1U S3R# R3AL1Z4D0."
  StrCpy $clzT2 "Mas isso vai te custar muito caro.$\r$\n$\r$\nQuer continuar?"
  Call clzBuild
FunctionEnd

Function clzLeave
  ${NSD_KillTimer} clzTick
FunctionEnd

!endif

; customHeader roda no topo do script: as duas telas pretas entram antes de qualquer outra página
!macro customHeader
  !ifndef BUILD_UNINSTALLER
    Page custom clzPage1 clzLeave
    Page custom clzPage2 clzLeave
  !endif
!macroend

!macro customInit
  !ifndef BUILD_UNINSTALLER
  InitPluginsDir
  StrCpy $clzUpgrade "0"
  ReadRegStr $R0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  ${If} $R0 != ""
    StrCpy $clzUpgrade "1"
  ${EndIf}
  ReadRegStr $R0 HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
  ${If} $R0 != ""
    StrCpy $clzUpgrade "1"
  ${EndIf}
  ${IfNot} ${Silent}
    ${If} $clzUpgrade == "1"
      File "/oname=$PLUGINSDIR\suspense.wav" "${BUILD_RESOURCES_DIR}\upgrade-music.wav"
    ${Else}
      File "/oname=$PLUGINSDIR\suspense.wav" "${BUILD_RESOURCES_DIR}\install-music.wav"
    ${EndIf}
    ; música em loop durante TODO o instalador; só para quando a instalação termina
    System::Call 'winmm::PlaySoundW(w "$PLUGINSDIR\suspense.wav", i 0, i 0x20009)'
  ${EndIf}
  !endif
!macroend

!macro customInstall
  System::Call 'winmm::PlaySoundW(i 0, i 0, i 0)'
!macroend
