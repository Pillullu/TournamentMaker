#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Defina ANDROID_HOME com a pasta do Android SDK}"
: "${TM_KEYSTORE:?Informe o caminho absoluto da chave de assinatura}"
: "${TM_PASSWORD_FILE:?Informe o caminho absoluto do arquivo de senha}"
tools="$ANDROID_HOME/build-tools/35.0.0"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
google=https://dl.google.com/dl/android/maven2/androidx
mkdir -p build

fetch() {
    if [[ ! -f "build/$1" ]]; then
        curl --fail --location --retry 2 --output "build/$1.tmp" "$2"
        mv "build/$1.tmp" "build/$1"
    fi
    printf '%s  build/%s\n' "$3" "$1" | sha256sum --check
}

fetch ecj.jar https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.40.0/ecj-3.40.0.jar 05cc22a24e7982970f63a405fc6c820bc80b806f27f3c5a6236fc475f8f7152b
fetch browser.aar "$google/browser/browser/1.8.0/browser-1.8.0.aar" 2d6167b33bf6a064c37501501543702349e850ac62c732d1efa4e71063675456
fetch core.aar "$google/core/core/1.13.1/core-1.13.1.aar" 2c27de199535675005553066597a4b20fa1eea7c228ab4ef6b32b5fe39ca1f59
fetch annotation.jar "$google/annotation/annotation-jvm/1.8.0/annotation-jvm-1.8.0.jar" 9aab326d9492800991854360ac248f493ce7f7c3183519309b78ace9e240f6f6
fetch collection.jar "$google/collection/collection/1.1.0/collection-1.1.0.jar" 632a0e5407461de774409352940e292a291037724207a787820c77daf7d33b72

unzip -p build/browser.aar classes.jar > build/browser.jar
unzip -p build/core.aar classes.jar > build/core.jar
temp=$(mktemp -d build/apk.XXXXXXXX)
trap 'rm -rf "$temp"' EXIT
mkdir -p "$temp"/{classes,generated,dex}
"$tools/aapt2" compile --dir res -o "$temp/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest AndroidManifest.xml --java "$temp/generated" \
    -o "$temp/unsigned.apk" "$temp/resources.zip"
java -jar build/ecj.jar -1.8 -proc:none -encoding UTF-8 \
    -cp "$platform:build/browser.jar:build/core.jar:build/annotation.jar:build/collection.jar" \
    -d "$temp/classes" src "$temp/generated"
java -cp "$tools/lib/d8.jar" com.android.tools.r8.R8 --release --min-api 26 \
    --lib "$platform" --pg-conf rules.pro --output "$temp/dex" \
    build/browser.jar build/core.jar build/annotation.jar build/collection.jar \
    "$temp"/classes/br/com/pillullu/tournamentmaker/*.class
zip -q -j "$temp/unsigned.apk" "$temp/dex/classes.dex"
"$tools/zipalign" -f 4 "$temp/unsigned.apk" "$temp/aligned.apk"
"$tools/apksigner" sign --ks "$TM_KEYSTORE" --ks-key-alias tournamentmaker \
    --ks-pass "file:$TM_PASSWORD_FILE" --out "$temp/signed.apk" "$temp/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$temp/signed.apk"
mv "$temp/signed.apk" TournamentMaker.apk
