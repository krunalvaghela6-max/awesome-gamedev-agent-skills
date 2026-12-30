//go:build windows

// Thunder Shift for Windows: one window that shows the game with WebView2,
// the Edge engine that is part of Windows 10 and 11.
package main

import (
	"bytes"
	_ "embed"
	"os"
	"path/filepath"
	"runtime"
	"unsafe"

	"github.com/jchv/go-webview2/pkg/edge"
	"github.com/jchv/go-webview2/webviewloader"
	"golang.org/x/sys/windows"
)

//go:embed index.html
var game []byte

const (
	title = "Thunder Shift"
	host  = "thundershift.example" // .example never exists on the internet

	wmDestroy    = 0x0002
	wmMove       = 0x0003
	wmSize       = 0x0005
	wmActivate   = 0x0006
	wmKeyDown    = 0x0100
	wmDpiChanged = 0x02E0
	keyF11       = 0x7A
	styleWindow  = 0x00CF0000 // WS_OVERLAPPEDWINDOW
	styleVisible = 0x10000000
	swpFrame     = 0x0020
	swpNoZOrder  = 0x0004
)

// The page asks for fullscreen through this object, as it does in the Android app.
const shell = `if(window===top){
 let full=false;
 window.ThunderShell={isFull:()=>full,toggleFull(){full=!full;chrome.webview.postMessage('full')}};
}`

type rect struct{ left, top, right, bottom int32 }

type placement struct {
	length, flags, show uint32
	min, max            [2]int32
	normal              rect
}

type monitorInfo struct {
	size          uint32
	monitor, work rect
	flags         uint32
}

type class struct {
	size, style          uint32
	proc                 uintptr
	classExtra, wndExtra int32
	instance             windows.Handle
	icon, cursor, brush  uintptr
	menu, name           *uint16
	smallIcon            uintptr
}

type message struct {
	window         uintptr
	id             uint32
	wparam, lparam uintptr
	time           uint32
	x, y           int32
	private        uint32
}

var (
	user32 = windows.NewLazySystemDLL("user32.dll")
	gdi32  = windows.NewLazySystemDLL("gdi32.dll")

	window uintptr
	view   *edge.Chromium
	full   bool
	before placement
)

func call(name string, args ...uintptr) uintptr {
	result, _, _ := user32.NewProc(name).Call(args...)
	return result
}

func text(s string) *uint16 {
	p, _ := windows.UTF16PtrFromString(s)
	return p
}

func toggleFull() {
	const gwlStyle = ^uintptr(15) // -16
	full = !full
	if full {
		before.length = uint32(unsafe.Sizeof(before))
		call("GetWindowPlacement", window, uintptr(unsafe.Pointer(&before)))
		info := monitorInfo{}
		info.size = uint32(unsafe.Sizeof(info))
		call("GetMonitorInfoW", call("MonitorFromWindow", window, 2), uintptr(unsafe.Pointer(&info)))
		m := info.monitor
		call("SetWindowLongPtrW", window, gwlStyle, styleVisible)
		call("SetWindowPos", window, 0, uintptr(m.left), uintptr(m.top), uintptr(m.right-m.left), uintptr(m.bottom-m.top), swpFrame)
		return
	}
	call("SetWindowLongPtrW", window, gwlStyle, styleWindow|styleVisible)
	call("SetWindowPlacement", window, uintptr(unsafe.Pointer(&before)))
	call("SetWindowPos", window, 0, 0, 0, 0, 0, swpFrame|swpNoZOrder|0x0003) // keep place and size
}

// Keys that WebView2 offers to the window before the page.
func shortcut(key uint) bool {
	if key != keyF11 {
		return false
	}
	view.Eval("window.ThunderShell&&ThunderShell.toggleFull()")
	return true
}

func procedure(w, id, wparam, lparam uintptr) uintptr {
	switch id {
	case wmDestroy:
		call("PostQuitMessage", 0)
		return 0
	case wmMove:
		_ = view.NotifyParentWindowPositionChanged()
	case wmSize:
		if view.GetController() == nil {
			break
		}
		if wparam == 1 { // minimised: the page sees that it is hidden and pauses
			_ = view.Hide()
		} else {
			_ = view.Show()
			view.Resize()
		}
	case wmActivate:
		if wparam&0xffff != 0 && view.GetController() != nil {
			view.Focus()
			return 0
		}
	case wmKeyDown:
		if view.GetController() != nil && shortcut(uint(wparam)) {
			return 0
		}
	case wmDpiChanged:
		r := *(**rect)(unsafe.Pointer(&lparam))
		call("SetWindowPos", w, 0, uintptr(r.left), uintptr(r.top), uintptr(r.right-r.left), uintptr(r.bottom-r.top), swpNoZOrder)
		return 0
	}
	return call("DefWindowProcW", w, id, wparam, lparam)
}

func createWindow() {
	var instance windows.Handle
	_ = windows.GetModuleHandleEx(0, nil, &instance)
	brush, _, _ := gdi32.NewProc("CreateSolidBrush").Call(0x241408) // the loading screen's dark blue
	icon := call("LoadIconW", uintptr(instance), 1)
	name := text("ThunderShift")
	c := class{proc: windows.NewCallback(procedure), instance: instance, icon: icon, smallIcon: icon,
		cursor: call("LoadCursorW", 0, 32512), brush: brush, name: name}
	c.size = uint32(unsafe.Sizeof(c))
	call("RegisterClassExW", uintptr(unsafe.Pointer(&c)))
	// Most of the main screen, in the middle.
	sw, sh := call("GetSystemMetrics", 0), call("GetSystemMetrics", 1)
	w, h := sw*4/5, sh*4/5
	window = call("CreateWindowExW", 0, uintptr(unsafe.Pointer(name)), uintptr(unsafe.Pointer(text(title))),
		styleWindow, (sw-w)/2, (sh-h)/2, w, h, 0, 0, uintptr(instance), 0)
	call("ShowWindow", window, 5)
	call("UpdateWindow", window)
}

// Writes a file unless it is already there.
func unpack(file string, content []byte) error {
	if old, err := os.ReadFile(file); err == nil && bytes.Equal(old, content) {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil {
		return err
	}
	return os.WriteFile(file, content, 0o644)
}

func ask(s string, buttons uintptr) uintptr {
	return call("MessageBoxW", 0, uintptr(unsafe.Pointer(text(s))), uintptr(unsafe.Pointer(text(title))), buttons)
}

func openInBrowser(page string) {
	const yesNoQuestion, yes = 0x24, 6
	if ask("This computer has no Microsoft Edge WebView2, which the game window needs.\n\nPlay in your web browser instead?", yesNoQuestion) == yes {
		_ = windows.ShellExecute(0, text("open"), text(page), nil, nil, windows.SW_SHOWNORMAL)
	}
}

func main() {
	runtime.LockOSThread()
	// A second start brings the running game to the front.
	if _, err := windows.CreateMutex(nil, false, text("ThunderShiftGame")); err == windows.ERROR_ALREADY_EXISTS {
		if w := call("FindWindowW", uintptr(unsafe.Pointer(text("ThunderShift"))), 0); w != 0 {
			call("ShowWindow", w, 9)
			call("SetForegroundWindow", w)
		}
		return
	}
	data, err := os.UserCacheDir() // %LocalAppData%
	if err != nil {
		data = os.TempDir()
	}
	data = filepath.Join(data, title)
	// The game is unpacked next to its save, because WebView2 shows pages from a folder.
	page := filepath.Join(data, "game", "index.html")
	if err := unpack(page, game); err != nil {
		ask("The game could not be unpacked:\n"+err.Error(), 0x10)
		return
	}
	// Microsoft's small loader. Once loaded from its file, the library below finds it by name.
	loader := filepath.Join(data, "WebView2Loader.dll")
	if unpack(loader, webviewloader.WebView2Loader) == nil {
		_, _ = windows.LoadLibrary(loader)
	}
	if version, err := webviewloader.GetInstalledVersion(); err != nil || version == "" {
		openInBrowser(page)
		return
	}
	// Sound may start with the game; a laptop with two graphics chips uses the fast one.
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", os.Getenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS")+
		" --autoplay-policy=no-user-gesture-required --force_high_performance_gpu")
	os.Setenv("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "FF081424")

	view = edge.NewChromium()
	view.DataPath = filepath.Join(data, "save")
	view.MessageCallback = func(m string) {
		if m == "full" {
			toggleFull()
		}
	}
	view.AcceleratorKeyCallback = shortcut
	createWindow()
	if !view.Embed(window) {
		openInBrowser(page)
		return
	}
	view.Resize()
	if s, err := view.GetSettings(); err == nil {
		_ = s.PutAreDevToolsEnabled(false)
		_ = s.PutAreDefaultContextMenusEnabled(false)
		_ = s.PutAreBrowserAcceleratorKeysEnabled(false)
		_ = s.PutIsZoomControlEnabled(false)
		_ = s.PutIsStatusBarEnabled(false)
	}
	view.Init(shell)
	files := view.GetICoreWebView2_3()
	if files == nil || files.SetVirtualHostNameToFolderMapping(host, filepath.Dir(page), edge.COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_DENY) != nil {
		openInBrowser(page)
		return
	}
	view.Navigate("https://" + host + "/index.html")
	view.Focus()

	var m message
	for int32(call("GetMessageW", uintptr(unsafe.Pointer(&m)), 0, 0, 0)) > 0 {
		call("TranslateMessage", uintptr(unsafe.Pointer(&m)))
		call("DispatchMessageW", uintptr(unsafe.Pointer(&m)))
	}
}
