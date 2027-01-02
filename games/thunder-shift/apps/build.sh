#!/usr/bin/env bash
# Builds dist/ThunderShift.apk and dist/ThunderShift.exe from ../index.html.
#   ./build.sh [android|windows]     (default: both)
# Needs: JDK 11+, aapt, zipalign, apksigner, dalvik-exchange (Debian/Ubuntu packages), Go 1.24+.
# The APK is signed with $THUNDER_KEYSTORE and $THUNDER_KEYPASS (alias "thundershift").
# THUNDER_DEBUG=1 makes an APK that test/android.mjs can look into. Never give that one to players.
# Keep that key out of the repository. Updates only install over an app signed with the same key.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
what=${1:-both}
version=1.0.25
code=26
out=$here/dist
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$out"

if [ "$what" != windows ]; then
  : "${THUNDER_KEYSTORE:?path of the signing key}" "${THUNDER_KEYPASS:?password of the signing key}"
  export THUNDER_KEYPASS
  # Android 14's own classes and resources, from Maven Central.
  sdk=${ANDROID_JAR:-$HOME/.cache/thundershift/android-34.jar}
  if [ ! -f "$sdk" ]; then
    mkdir -p "$(dirname "$sdk")"
    curl -fL -o "$sdk.part" https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
    mv "$sdk.part" "$sdk"
  fi
  mkdir -p "$work"/{classes,assets,dex}
  cp "$here/../index.html" "$work/assets/"
  javac -Xlint:-options -nowarn --release 8 -cp "$sdk" -d "$work/classes" $(find "$here/android/src" -name '*.java')
  dalvik-exchange --dex --min-sdk-version=24 --output="$work/dex/classes.dex" "$work/classes"
  aapt package ${THUNDER_DEBUG:+--debug-mode} -f -F "$work/app.apk" -M "$here/android/AndroidManifest.xml" -S "$here/android/res" -A "$work/assets" \
    -I "$sdk" --min-sdk-version 24 --target-sdk-version 34 --version-code "$code" --version-name "$version" "$work/dex"
  zipalign -f -p 4 "$work/app.apk" "$work/aligned.apk"
  apksigner sign --ks "$THUNDER_KEYSTORE" --ks-key-alias thundershift --ks-pass env:THUNDER_KEYPASS \
    --v4-signing-enabled false --out "$out/ThunderShift.apk" "$work/aligned.apk"
  apksigner verify --min-sdk-version 24 "$out/ThunderShift.apk"
fi

if [ "$what" != android ]; then
  cp -r "$here/windows/." "$work/win"
  cp "$here/../index.html" "$work/win/"
  cd "$work/win"
  go run github.com/tc-hib/go-winres@v0.3.3 make --arch amd64
  GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o "$out/ThunderShift.exe" .
fi
ls -l "$out"
