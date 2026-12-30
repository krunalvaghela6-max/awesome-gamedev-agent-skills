#!/usr/bin/env bash
# Installs dist/ThunderShift.apk on the connected phone or emulator and uses it like a player.
set -euo pipefail
trap 'echo "stopped at line $LINENO"' ERR
dist=$(cd "$(dirname "$0")/../dist" && pwd)
app=com.thundershift.game
adb() { timeout 90 "$(type -P adb)" "$@"; }
fail() { shot failed || true; echo "FAILED: $1"; exit 1; }
# Saves a picture of the screen, and prints a small copy so that the log alone tells what happened.
shot() {
  # An emulator without a graphics chip is too busy to photograph itself, so ask it from outside first.
  local folder; folder=$(mktemp -d)
  adb emu screenrecord screenshot "$folder" > /dev/null 2>&1 || true
  sleep 2
  if [ -n "$(ls "$folder")" ]; then mv "$folder"/* "$dist/$1.png"; else adb exec-out screencap -p > "$dist/$1.png" || echo "no picture of $1"; fi
  if command -v convert > /dev/null && [ -s "$dist/$1.png" ]; then echo "PICTURE $1 $(convert "$dist/$1.png" -resize 800x800 -quality 70 jpg:- | base64 -w0)"; fi
}
front() { adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -q "$app"; }
start() { adb shell am start -W -n "$app/.MainActivity"; }
healthy() {
  if adb logcat -d | grep -E "FATAL EXCEPTION|ANR in $app|INFO:CONSOLE.*(Uncaught|Error)"; then fail "$1"; fi
  front || fail "$1: the game is not on the screen"
  echo "ok: $1"
}

adb install -r "$dist/ThunderShift.apk"
adb logcat -c
start
sleep "${WAIT:-90}"
adb logcat -d | grep -o "Loading com.*webview version [0-9.]*" | tail -1
shot home
healthy 'the game starts'
adb shell input keyevent KEYCODE_Q
sleep 25
shot race
healthy 'a race runs'
adb shell input keyevent KEYCODE_BACK
sleep 6
shot back
healthy 'back pauses the race'
adb shell input keyevent KEYCODE_HOME
sleep 5
start
sleep 15
shot resumed
healthy 'the game returns from the background'
adb shell am force-stop "$app"
start
sleep 40
healthy 'the game starts again'
adb shell input keyevent KEYCODE_BACK
sleep 8
if front; then fail 'back on the home screen closes the game'; fi
echo 'ok: back on the home screen closes the game'
