# Starts dist\ThunderShift.exe on Windows and uses it like a player: keys, fullscreen, restart.
$ErrorActionPreference = 'Stop'
$dist = (Resolve-Path "$PSScriptRoot\..\dist").Path
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices;
public struct Box { public int Left, Top, Right, Bottom; }
public static class Native {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr w, out Box b);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr w);
}
'@
$screen = [Windows.Forms.Screen]::PrimaryScreen.Bounds

function Check($ok, $what) { if (-not $ok) { Shot 'failed'; throw "FAILED: $what" }; Write-Host "ok: $what" }
function Colours($image) {
  $seen = @{}
  for ($x = 0; $x -lt $image.Width; $x += 9) { for ($y = 0; $y -lt $image.Height; $y += 9) { $seen[$image.GetPixel($x, $y).ToArgb()] = 1 } }
  $seen.Count
}
# Saves a picture of the screen, and prints a small copy so that the log alone tells what happened.
function Shot($name) {
  $image = New-Object Drawing.Bitmap $screen.Width, $screen.Height
  [Drawing.Graphics]::FromImage($image).CopyFromScreen(0, 0, 0, 0, $image.Size)
  $image.Save("$dist\$name.png")
  $small = New-Object Drawing.Bitmap $image, 640, ([int](640 * $screen.Height / $screen.Width))
  $memory = New-Object IO.MemoryStream
  $small.Save($memory, [Drawing.Imaging.ImageFormat]::Jpeg)
  Write-Host "PICTURE $name $([Convert]::ToBase64String($memory.ToArray()))"
  $script:colours = Colours $image
}
function Box { $b = New-Object Box; [void][Native]::GetWindowRect($app.MainWindowHandle, [ref]$b); "$($b.Left),$($b.Top),$($b.Right),$($b.Bottom)" }
function Keys($keys) { [void][Native]::SetForegroundWindow($app.MainWindowHandle); Start-Sleep 1; [Windows.Forms.SendKeys]::SendWait($keys); Start-Sleep 5 }
function Start-Game {
  $script:app = Start-Process "$dist\ThunderShift.exe" -PassThru
  Start-Sleep 25
  $app.Refresh()
  Check (-not $app.HasExited -and $app.MainWindowTitle -eq 'Thunder Shift') 'the game window is open'
}
function Stop-Game { [void]$app.CloseMainWindow(); Check ($app.WaitForExit(15000)) 'closing the window ends the game'; Start-Sleep 3 }

Start-Game
Shot 'home'
Check ($colours -gt 1500) "the game draws a picture ($colours colours)"
$window = Box
Keys '{F11}'
Check ((Box) -eq "0,0,$($screen.Width),$($screen.Height)") 'F11 covers the whole screen'
Shot 'fullscreen'
Keys '{F11}'
Check ((Box) -eq $window) 'F11 again restores the window'

$second = Start-Process "$dist\ThunderShift.exe" -PassThru
Check ($second.WaitForExit(10000)) 'a second start does not open a second game'

Keys 'q'
Start-Sleep 12
Shot 'race'
Keys '{ESC}'
Shot 'pause'
Stop-Game
$save = "$env:LOCALAPPDATA\Thunder Shift\save\EBWebView\Default\Local Storage\leveldb"
Check ((Get-ChildItem $save -Include *.log, *.ldb -Recurse | Select-String -SimpleMatch 'apextide' -Encoding ascii -List).Count -gt 0) 'the save is on the disk'
Start-Game
Shot 'again'
Stop-Game
