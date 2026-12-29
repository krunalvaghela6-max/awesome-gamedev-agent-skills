#!/usr/bin/env bash
# Builds a signed APK for testing and an AAB for Google Play.
# Needs Gradle 8.13+, JDK 17+ and node.
#   ANDROID_HOME    Android SDK with platform 36 and build-tools 36
#   ESBUILD_MODULES folder that contains node_modules/esbuild
#   KEYSTORE        signing key (created when missing) and KEYSTORE_PASS. Keep both: updates need the same key.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${ANDROID_HOME:?}" "${ESBUILD_MODULES:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"
out="${1:-$here/build}"
export KEYSTORE_PASS KEYSTORE ESBUILD_MODULES ANDROID_HOME
mkdir -p "$out"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -storepass:env KEYSTORE_PASS -alias thunder \
    -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=Thunder Shift"
fi
gradle -p "$here" --console=plain --max-workers=2 assembleRelease bundleRelease
name=Thunder-Shift
if grep -q '^appId=ca-app-pub-3940256099942544' "$here/ads.properties"; then
  name=Thunder-Shift-TEST-ADS
  echo "WARNING: ads.properties still has Google's test IDs. Do not publish this build."
fi
cp "$here/build/outputs/apk/release/android-release.apk" "$out/$name.apk" 2>/dev/null || cp "$here"/build/outputs/apk/release/*.apk "$out/$name.apk"
cp "$here"/build/outputs/bundle/release/*.aab "$out/$name.aab"
echo "Built $out/$name.apk and $out/$name.aab"
