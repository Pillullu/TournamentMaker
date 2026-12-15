# TournamentMaker para Android

[Baixar o APK assinado](https://raw.githubusercontent.com/Pillullu/TournamentMaker/main/android/TournamentMaker.apk) · [Abrir o site](https://tournament-maker-br.vercel.app) · [Conferir o SHA-256](TournamentMaker.apk.sha256)

## Como instalar no celular

1. Abra o link de download acima no Chrome do Android. Se estiver navegando pelo GitHub, entre em **android → TournamentMaker.apk → Download raw file**.
2. Abra **Downloads** e toque em **TournamentMaker.apk**.
3. Se o Android pedir autorização para essa fonte, confira o nome do arquivo e o repositório antes de prosseguir. Siga as instruções do sistema e toque em **Instalar**. Você pode retirar a permissão da fonte depois.
4. Toque em **Abrir** e entre na sua conta do TournamentMaker. O app usa a internet e o navegador compatível do aparelho. Use o Chrome atualizado para a experiência em tela cheia.
5. Em aparelhos que exigem verificação do desenvolvedor, consulte a [orientação oficial do Android](https://support.google.com/android/answer/17588095?hl=pt-BR). Este pacote é distribuído diretamente pelo projeto.

## Atualizações

O instalador abre o endereço de produção da Vercel em uma Trusted Web Activity. Se o navegador não oferecer esse recurso, o site abre em uma aba. Quando uma mudança no site for publicada, feche o app e abra novamente. O login e os campeonatos da conta usam o mesmo Supabase do site. Os dados de visitante pertencem ao navegador e ao endereço em que foram criados.

Para uma nova versão do instalador Android, volte ao link de download e toque em **Atualizar** ao abrir o arquivo. A versão do APK só muda quando o código ou os recursos do Android mudam. O histórico de mudanças do site está na [branch main](https://github.com/Pillullu/TournamentMaker/commits/main/).

## Compilar o instalador

Use Linux ou WSL com Java 21, Android SDK Platform 35, Build Tools 35.0.0, Bash, curl, unzip, zip e sha256sum. Na pasta android, defina ANDROID_HOME e os caminhos absolutos TM_KEYSTORE e TM_PASSWORD_FILE para a chave PKCS12 e seu arquivo de senha, guardados fora do repositório. Execute `bash build.sh`. As bibliotecas AndroidX e o compilador ECJ são baixados com conferência de SHA-256.

Para distribuir uma atualização, aumente versionCode e versionName em AndroidManifest.xml, assine com a mesma chave, execute `sha256sum TournamentMaker.apk > TournamentMaker.apk.sha256` e publique o APK e o checksum juntos. O domínio confere a assinatura por meio de [assetlinks.json](../public/.well-known/assetlinks.json).
