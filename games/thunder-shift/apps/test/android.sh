#!/usr/bin/env bash
# Installs dist/ThunderShift.apk on the connected phone or emulator, starts it and takes pictures.
set -euo pipefail
dist=$(cd "$(dirname "$0")/../dist" && pwd)
app=com.thundershift.game
# Saves a picture of the screen, and prints a small copy so that the log alone tells what happened.
shot() {
  adb exec-out screencap -p > "$dist/$1.png"
  if command -v convert > /dev/null; then echo "PICTURE $1 $(convert "$dist/$1.png" -resize 800x800 -quality 70 jpg:- | base64 -w0)"; fi
}
front() { adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -q "$app"; }
adb install -r "$dist/ThunderShift.apk"
adb logcat -c
adb shell am start -W -n "$app/.MainActivity"
sleep "${WAIT:-60}"
shot home
adb logcat -d | grep -E "chromium|AndroidRuntime|WebView.*[Vv]ersion|$app" | tail -40
front || { echo "the game is not on the screen"; exit 1; }
if adb logcat -d | grep -E "FATAL EXCEPTION|INFO:CONSOLE.*(Uncaught|Error)"; then exit 1; fi
