; Experiência de instalação/upgrade no estilo "sistema" do Clareza.

!define MUI_WELCOMEPAGE_TITLE "SISTEMA: INSTALAÇÃO"
!define MUI_WELCOMEPAGE_TEXT "O sistema vai ser instalado neste computador.$\r$\n$\r$\nDaqui para a frente, só depende de você.$\r$\n$\r$\nClique em Avançar para começar."

!macro customInit
  InitPluginsDir
  ; Se já existe uma instalação, é upgrade; senão, primeira instalação.
  StrCpy $R9 "0"
  ReadRegStr $R0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  ${If} $R0 != ""
    StrCpy $R9 "1"
  ${EndIf}
  ReadRegStr $R0 HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
  ${If} $R0 != ""
    StrCpy $R9 "1"
  ${EndIf}

  ${IfNot} ${Silent}
    File "/oname=$PLUGINSDIR\suspense.wav" "${BUILD_RESOURCES_DIR}\suspense.wav"
    System::Call 'winmm::PlaySoundW(w "$PLUGINSDIR\suspense.wav", i 0, i 0x20009)'
    ${If} $R9 == "1"
      MessageBox MB_YESNO|MB_ICONINFORMATION "UPGRADE DO SISTEMA DETECTADO.$\r$\n$\r$\nSeus dados, metas e pontos serão mantidos.$\r$\n$\r$\nIniciar o upgrade?" IDYES clz_go
      System::Call 'winmm::PlaySoundW(i 0, i 0, i 0)'
      Abort
    ${Else}
      MessageBox MB_YESNO|MB_ICONQUESTION "Você tem certeza disso?" IDYES clz_q2
      System::Call 'winmm::PlaySoundW(i 0, i 0, i 0)'
      Abort
      clz_q2:
      MessageBox MB_YESNO|MB_ICONEXCLAMATION "Tudo o que você tentou até hoje e não conseguiu será realizado.$\r$\n$\r$\nMas isso vai te custar muito caro.$\r$\n$\r$\nQuer continuar?" IDYES clz_go
      System::Call 'winmm::PlaySoundW(i 0, i 0, i 0)'
      Abort
    ${EndIf}
    clz_go:
    System::Call 'winmm::PlaySoundW(i 0, i 0, i 0)'
  ${EndIf}
!macroend
