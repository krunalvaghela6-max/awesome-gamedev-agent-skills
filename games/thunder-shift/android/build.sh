#!/usr/bin/env bash
# Builds a signed APK without Gradle.
# Needs: aapt2, zipalign, apksigner, dalvik-exchange (all in Ubuntu), a JDK and node.
#   ANDROID_JAR     android.jar for API 34
#   ESBUILD_MODULES folder that contains node_modules/esbuild
#   KEYSTORE        signing key (created when missing) and KEYSTORE_PASS. Keep both: updates need the same key.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${ANDROID_JAR:?}" "${ESBUILD_MODULES:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"
out="${1:-$here/build/Thunder-Shift.apk}"
version_name="${VERSION_NAME:-1.0.0}" version_code="${VERSION_CODE:-1}"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
mkdir -p "$work/assets" "$work/classes" "$(dirname "$out")"
export KEYSTORE_PASS

node "$here/prepare.mjs" "$here/../index.html" "$work/assets/index.html" "$ESBUILD_MODULES"
aapt2 compile --dir "$here/res" -o "$work/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest "$here/AndroidManifest.xml" -A "$work/assets" \
  --min-sdk-version 29 --target-sdk-version 34 --version-code "$version_code" --version-name "$version_name" \
  -o "$work/base.apk" "$work/res.zip"
javac -nowarn --release 8 -cp "$ANDROID_JAR" -d "$work/classes" $(find "$here/src" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$work/classes.dex" "$work/classes"
(cd "$work" && zip -q -j base.apk classes.dex)
zipalign -f -p 4 "$work/base.apk" "$work/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -storepass:env KEYSTORE_PASS -alias thunder \
    -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=Thunder Shift"
fi
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --min-sdk-version 29 --v2-signing-enabled true --v3-signing-enabled true --out "$out" "$work/aligned.apk"
apksigner verify --min-sdk-version 29 "$out"
echo "Built $out"
