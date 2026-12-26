#!/bin/bash
# Hình nền của Mai: đổi ảnh nền Mac (và màn hình khoá) bằng ảnh chụp thật mỗi 2 giờ, theo mùa và theo giờ (tối là trời sao, vũ trụ).
# Ảnh lấy từ Wikimedia Commons (ảnh tự do). Không tốn token, không cần cài thêm gì.
# Gỡ bỏ: chạy lại script này với chữ "go":  bash cai-man-hinh-khoa-mac.sh go
# Không dùng set -e: một bước lỗi không được làm dừng cả phần cài hình nền động
DIR="$HOME/Library/Application Support/HinhNenMai"
PLIST="$HOME/Library/LaunchAgents/vn.hinhnenmai.doianh.plist"
UID_NAY=$(id -u)

if [ "$1" = "go" ]; then
  launchctl bootout "gui/$UID_NAY" "$PLIST" 2>/dev/null || true
  rm -f "$PLIST"; rm -rf "$DIR"; launchctl bootout "gui/$UID_NAY" "$HOME/Library/LaunchAgents/vn.hinhnenmai.hinhnendong.plist" 2>/dev/null || true; rm -f "$HOME/Library/LaunchAgents/vn.hinhnenmai.hinhnendong.plist"; pkill -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true; for f in "$HOME/Applications/"H*Mai.app; do [ -e "$f" ] && rm -rf "$f"; done || true
  echo "Đã gỡ phần đổi ảnh màn hình khoá và ứng dụng Hình nền của Mai."
  exit 0
fi

mkdir -p "$DIR" "$HOME/Library/LaunchAgents"

cat > "$DIR/doi-anh.sh" <<'EOS'
#!/bin/bash
# Khi hình nền động đang chạy, nó tự đặt ảnh màn hình khoá trùng cảnh đang hiện, nên bỏ qua
pgrep -f 'HinhNenCuaMai.app/Contents/MacOS' >/dev/null 2>&1 && exit 0
DIR="$HOME/Library/Application Support/HinhNenMai"
THANG=$((10#$(date +%m))); GIO=$((10#$(date +%H)))
CHUNG=("Mount Fuji" "Machu Picchu" "Santorini" "Matterhorn" "Lofoten" "Dolomites" "Hallstatt" "Moraine Lake" "Grand Canyon" "Yosemite"
 "Ha Long Bay" "Taj Mahal" "Angkor Wat" "Patagonia" "Iceland waterfall" "Kirkjufell" "Lake Bled" "Plitvice" "Monument Valley" "Antelope Canyon"
 "Zhangjiajie" "Guilin" "Tuscany" "Sahara" "Maldives" "Bora Bora" "Milford Sound" "Venice" "Prague" "Petra" "Cappadocia" "Neuschwanstein"
 "Mont Saint-Michel" "Swiss Alps" "Norway fjord" "Banff" "Torres del Paine" "Uluru" "Pamukkale" "Bagan" "Kyoto" "Sydney Opera House"
 "cat" "kitten" "tiger" "snow leopard" "lion" "polar bear" "humpback whale" "flamingo")
case $THANG in
  12|1|2) MUA=("snow mountain" "winter forest snow" "aurora borealis" "frozen lake" "snowy village" "Christmas market" "ice cave" "red fox snow" "snowy owl" "Japanese macaque snow");;
  3|4|5) MUA=("cherry blossoms" "tulip fields" "spring flowers meadow" "Mount Fuji cherry blossoms" "Keukenhof" "wisteria" "spring forest" "hummingbird" "butterfly" "Hanami");;
  6|7|8) MUA=("lavender field" "tropical beach" "sunflower field" "Maldives" "coral reef" "summer alpine meadow" "waterfall" "Bora Bora" "sea turtle" "dolphin");;
  *) MUA=("autumn forest" "autumn maple Kyoto" "rice terraces" "autumn leaves lake" "fall foliage" "autumn Japan" "deer autumn" "vineyard autumn" "Jiuzhaigou" "golden larch");;
esac
DEM=("Milky Way" "aurora borealis" "star trails" "nebula" "galaxy" "Saturn" "Earth from space" "full moon" "Orion Nebula" "Andromeda Galaxy")
if [ "$GIO" -ge 19 ] || [ "$GIO" -lt 5 ]; then TUKHOA=("${DEM[@]}" "${DEM[@]}" "${MUA[@]}");
else TUKHOA=("${CHUNG[@]}" "${MUA[@]}" "${MUA[@]}" "${MUA[@]}"); fi
TK="${TUKHOA[$RANDOM % ${#TUKHOA[@]}]}"
TKMA=$(printf '%s' "$TK" | sed 's/ /%20/g')
URL="https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=40&prop=imageinfo&iiprop=url%7Csize&iiurlwidth=3840&gsrsearch=incategory%3AFeatured_pictures_on_Wikimedia_Commons%20${TKMA}"
JSON=$(curl -fsSL -A "HinhNenMai/1.0 (personal wallpaper)" "$URL") || exit 0
ANH=$(osascript -l JavaScript -e 'function run(a){try{var p=JSON.parse(a[0]).query.pages.filter(function(x){var i=x.imageinfo&&x.imageinfo[0];return i&&i.thumburl&&i.width>i.height*1.2&&i.width>=2000});if(!p.length)return "";return p[Math.floor(Math.random()*p.length)].imageinfo[0].thumburl}catch(e){return ""}}' "$JSON")
[ -z "$ANH" ] && exit 0
TEP="$DIR/anh-$(date +%s).jpg"
curl -fsSL -A "HinhNenMai/1.0 (personal wallpaper)" -o "$TEP" "$ANH" || exit 0
osascript -l JavaScript -e 'ObjC.import("AppKit"); function run(a){var u=$.NSURL.fileURLWithPath(a[0]);var ws=$.NSWorkspace.sharedWorkspace;var sc=$.NSScreen.screens;for(var i=0;i<sc.count;i++){ws.setDesktopImageURLForScreenOptionsError(u,sc.objectAtIndex(i),$({}),null)}}' "$TEP"
ls -t "$DIR"/anh-*.jpg 2>/dev/null | tail -n +4 | while read -r f; do rm -f "$f"; done
EOS
chmod +x "$DIR/doi-anh.sh"

cat > "$PLIST" <<EOP
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>vn.hinhnenmai.doianh</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$DIR/doi-anh.sh</string></array>
  <key>StartInterval</key><integer>7200</integer>
  <key>RunAtLoad</key><true/>
</dict></plist>
EOP

launchctl bootout "gui/$UID_NAY" "$PLIST" 2>/dev/null || true
sleep 1
launchctl bootstrap "gui/$UID_NAY" "$PLIST" 2>/dev/null || launchctl load -w "$PLIST" 2>/dev/null || true
# Hình nền động thật sự: nằm sau các biểu tượng màn hình, phủ kín cả phần tai thỏ, tự chạy khi mở máy.
# Biểu tượng trên thanh menu: "Bấm chơi với hình nền", "Hình nền khác", "Hiệu ứng khác", "Tắt hình nền động".
APP="$HOME/Applications/HinhNenCuaMai.app"
AGENT="$HOME/Library/LaunchAgents/vn.hinhnenmai.hinhnendong.plist"
# Tắt và xoá hẳn mọi bản cũ (bản mở cửa sổ web), kể cả biểu tượng trong Dock
launchctl bootout "gui/$UID_NAY" "$AGENT" 2>/dev/null || true
pkill -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true
for i in 1 2 3 4 5 6 7 8 9 10; do pgrep -f 'Applications/H.*Mai\.app/Contents/MacOS' >/dev/null 2>&1 || break; sleep 0.5; done
pkill -9 -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true
sleep 1
for f in "$HOME/Applications/"H*Mai.app; do [ -e "$f" ] && rm -rf "$f"; done || true
TAM="$DIR/dock.plist"
if defaults export com.apple.dock "$TAM" 2>/dev/null; then
  DOI=0; i=0
  while v=$(/usr/libexec/PlistBuddy -c "Print :persistent-apps:$i:tile-data:file-data:_CFURLString" "$TAM" 2>/dev/null); do
    case "$v" in *Mai.app*|*Mai.app/) /usr/libexec/PlistBuddy -c "Delete :persistent-apps:$i" "$TAM"; DOI=1;; *) i=$((i+1));; esac
  done
  if [ "$DOI" = 1 ]; then defaults import com.apple.dock "$TAM" && killall Dock 2>/dev/null || true; fi
  rm -f "$TAM"
fi
mkdir -p "$HOME/Applications"
JS="$DIR/hinh-nen-dong.js"
cat > "$JS" <<'EOJ'
ObjC.import('Cocoa');
ObjC.import('WebKit');
function ghi(t) { try { $.NSLog('HinhNen: ' + t); } catch (e) {} }
try { ObjC.import('CoreGraphics'); } catch (e) {}
try { ObjC.import('ApplicationServices'); } catch (e) {}
var LINK = 'https://ngocmai200301-blip.github.io/hinh-nen/?hinhnen=1&t=' + Date.now();
var MUC_NEN = -2147483628, MUC_CHOI = -2147483607;
try { MUC_NEN = $.CGWindowLevelForKey(2); MUC_CHOI = $.CGWindowLevelForKey(3) + 1; } catch (e) {}
var cacCuaSo = [], cacWeb = [], cacKhung = [], dangChoi = false, dk = null, mucChoi = null, thanh = null, theoDoi = [], coPhim = false, cuoiDi = 0;
function chayJs(ma) { cacWeb.forEach(function (w) { try { w.evaluateJavaScriptCompletionHandler(ma, null); } catch (e) {} }); }
function phim(k) { chayJs("window.__phim&&window.__phim('" + k + "')"); }
function datCheDo(choi) {
  dangChoi = choi;
  cacCuaSo.forEach(function (c, i) {
    c.setLevel(choi ? MUC_CHOI : MUC_NEN);
    c.setIgnoresMouseEvents(!choi);
    if (choi && i === 0) { c.makeKeyAndOrderFront(null); c.makeFirstResponder(cacWeb[0]); }
    else c.orderBack(null);
    c.setFrameDisplay(cacKhung[i], true);
  });
  if (choi) $.NSApplication.sharedApplication.activateIgnoringOtherApps(true);
  chayJs("document.documentElement.classList.toggle('plash-is-browsing-mode'," + (choi ? 'true' : 'false') + ")");
  if (mucChoi) mucChoi.setTitle(choi ? 'Xong, cho hình nền về sau biểu tượng' : 'Bấm chơi với hình nền (Control + Option + P)');
}
function an(f) { return function (x) { try { f(x); } catch (e) { ghi('loi ' + e); } }; }
ObjC.registerSubclass({
  name: 'MaiDieuKhien', superclass: 'NSObject',
  methods: {
    'choi:': { types: ['void', ['id']], implementation: an(function () { datCheDo(!dangChoi); }) },
    'khac:': { types: ['void', ['id']], implementation: an(function () { phim('sau'); }) },
    'hieuUng:': { types: ['void', ['id']], implementation: an(function () { phim('hieuung'); }) },
    'quyen:': { types: ['void', ['id']], implementation: an(function () { hoiQuyen(); }) },
    'thoat:': { types: ['void', ['id']], implementation: an(function () { $.NSApplication.sharedApplication.terminate(null); }) },
    'nhip:': { types: ['void', ['id']], implementation: an(function () { nhip(); }) }
  }
});
var LOP = 'NSWindow';
try { ObjC.registerSubclass({
  name: 'MaiCuaSo', superclass: 'NSWindow',
  methods: {
    'canBecomeKeyWindow': { types: ['bool', []], implementation: function () { return true; } },
    'canBecomeMainWindow': { types: ['bool', []], implementation: function () { return true; } }
  }
}); LOP = 'MaiCuaSo'; } catch (e) {}
function themMuc(menu, ten, hanhDong) {
  var m = $.NSMenuItem.alloc.initWithTitleActionKeyEquivalent(ten, hanhDong, '');
  m.setTarget(dk); menu.addItem(m); return m;
}
function taoCuaSo() {
  var mh = $.NSScreen.screens;
  for (var i = 0; i < mh.count; i++) {
    var khung = mh.objectAtIndex(i).frame;
    var c = $[LOP].alloc.initWithContentRectStyleMaskBackingDefer(khung, 0, 2, false);
    c.setLevel(MUC_NEN);
    // Mọi không gian, đứng yên, không xếp vào Cmd+Tab
    c.setCollectionBehavior(1 | 16 | 64);
    c.setIgnoresMouseEvents(true);
    c.setReleasedWhenClosed(false);
    c.setHasShadow(false);
    try { c.setCanHide(false); } catch (e) {}
    c.setBackgroundColor($.NSColor.blackColor);
    var cfg = $.WKWebViewConfiguration.alloc.init;
    try { cfg.setMediaTypesRequiringUserActionForPlayback(0); } catch (e) {}
    var w = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0, 0, khung.size.width, khung.size.height), cfg);
    // Không để WebKit dừng hoạt ảnh khi cửa sổ nằm sau màn hình nền
    try { w._setWindowOcclusionDetectionEnabled(false); } catch (e) {}
    try { w.setValueForKey(false, '_windowOcclusionDetectionEnabled'); } catch (e) {}
    w.setAutoresizingMask(18);
    c.setContentView(w);
    w.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(LINK)));
    c.orderBack(null);
    // macOS hay đẩy cửa sổ xuống dưới thanh menu: đặt lại cho phủ kín cả phần tai thỏ
    c.setFrameDisplay(khung, true);
    cacCuaSo.push(c); cacWeb.push(w); cacKhung.push(khung);
  }
}
function viTriTrong(i, p) {
  var k = cacKhung[i];
  if (p.x < k.origin.x || p.x > k.origin.x + k.size.width || p.y < k.origin.y || p.y > k.origin.y + k.size.height) return null;
  return { x: Math.round(p.x - k.origin.x), y: Math.round(k.size.height - (p.y - k.origin.y)) };
}
function laManHinhNen(p) {
  try {
    var so = $.NSWindow.windowNumberAtPointBelowWindowWithWindowNumber(p, 0);
    if (!so) return true;
    var ds = ObjC.castRefToObject($.CGWindowListCopyWindowInfo(8, so));
    if (ds && ds.count > 0) return ds.objectAtIndex(0).objectForKey('kCGWindowLayer').intValue < 0;
  } catch (e) {}
  try { return $.NSWorkspace.sharedWorkspace.frontmostApplication.bundleIdentifier.js === 'com.apple.finder'; } catch (e) { return false; }
}
function guiChuot(ham, p) {
  for (var i = 0; i < cacCuaSo.length; i++) { var v = viTriTrong(i, p); if (v) { try { cacWeb[i].evaluateJavaScriptCompletionHandler('window.' + ham + '&&window.' + ham + '(' + v.x + ',' + v.y + ')', null); } catch (e) {} } }
}
function ngheChuot() {
  try {
    theoDoi.push($.NSEvent.addGlobalMonitorForEventsMatchingMaskHandler(1 << 1, an(function () {
      if (dangChoi) return;
      var p = $.NSEvent.mouseLocation;
      if (laManHinhNen(p)) guiChuot('__nhapNen', p);
    })));
    theoDoi.push($.NSEvent.addGlobalMonitorForEventsMatchingMaskHandler(1 << 5, an(function () {
      if (dangChoi) return;
      var bay = Date.now(); if (bay - cuoiDi < 60) return; cuoiDi = bay;
      guiChuot('__diChuot', $.NSEvent.mouseLocation);
    })));
  } catch (e) {}
}
// Phím tắt toàn máy: Control + Option + → / ← / E / A / P
function duocDungPhim() { try { return !!$.AXIsProcessTrusted(); } catch (e) { return false; } }
function hoiQuyen() { try { $.AXIsProcessTrustedWithOptions($({ AXTrustedCheckOptionPrompt: true })); } catch (e) {} }
function nghePhim() {
  if (coPhim || !duocDungPhim()) return;
  try {
    theoDoi.push($.NSEvent.addGlobalMonitorForEventsMatchingMaskHandler(1 << 10, an(function (ev) {
      var f = ev.modifierFlags, k = ev.keyCode;
      if (!((f & (1 << 18)) && (f & (1 << 19)))) return;
      if (k === 124) phim('sau'); else if (k === 123) phim('truoc');
      else if (k === 14) phim('hieuung'); else if (k === 0) phim('anh');
      else if (k === 35) datCheDo(!dangChoi);
    })));
    coPhim = true;
  } catch (e) {}
}
// Đồng bộ màn hình khoá: đặt ảnh nền hệ thống trùng với cảnh đang hiện
var THU_MUC = $.NSHomeDirectory().js + '/Library/Application Support/HinhNenMai';
var anhDaDat = '';
function datAnhHeThong(u) {
  try {
    var du = $.NSData.dataWithContentsOfURL($.NSURL.URLWithString(u));
    if (!du || du.length < 20000) return;
    var fm = $.NSFileManager.defaultManager;
    fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(THU_MUC, true, null, null);
    var cu = fm.contentsOfDirectoryAtPathError(THU_MUC, null);
    if (cu) for (var i = 0; i < cu.count; i++) { var ten = cu.objectAtIndex(i).js; if (ten.indexOf('khoa-') === 0) fm.removeItemAtPathError(THU_MUC + '/' + ten, null); }
    var tep = THU_MUC + '/khoa-' + Date.now() + '.jpg';
    if (!du.writeToFileAtomically(tep, true)) return;
    var url = $.NSURL.fileURLWithPath(tep), ws = $.NSWorkspace.sharedWorkspace, mh = $.NSScreen.screens;
    for (var j = 0; j < mh.count; j++) ws.setDesktopImageURLForScreenOptionsError(url, mh.objectAtIndex(j), $({}), null);
  } catch (e) {}
}
function nhip() {
  nghePhim();
  cacCuaSo.forEach(function (c, i) { try { var f = c.frame, k = cacKhung[i]; if (f.size.height !== k.size.height || f.size.width !== k.size.width || f.origin.y !== k.origin.y || f.origin.x !== k.origin.x) { c.setFrameDisplay(k, true); c.setFrameOrigin(k.origin); } } catch (e) {} });
  if (!cacWeb.length) return;
  try {
    cacWeb[0].evaluateJavaScriptCompletionHandler('window.__anhNen ? window.__anhNen() : ""', function (kq) {
      try { var u = ObjC.unwrap(kq); if (typeof u === 'string' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u) && u !== anhDaDat) { anhDaDat = u; datAnhHeThong(u); } } catch (e) {}
    });
  } catch (e) {}
}
function batDau() {
  if (cacCuaSo.length) return;
  $.NSApplication.sharedApplication.setActivationPolicy(1);
  dk = $.MaiDieuKhien.alloc.init;
  taoCuaSo();
  thanh = $.NSStatusBar.systemStatusBar.statusItemWithLength(-1);
  thanh.button.setTitle('🌄');
  var menu = $.NSMenu.alloc.init;
  mucChoi = themMuc(menu, 'Bấm chơi với hình nền (Control + Option + P)', 'choi:');
  themMuc(menu, 'Hình nền khác (Control + Option + →)', 'khac:');
  themMuc(menu, 'Hiệu ứng khác (Control + Option + E)', 'hieuUng:');
  themMuc(menu, 'Bật phím tắt…', 'quyen:');
  menu.addItem($.NSMenuItem.separatorItem);
  themMuc(menu, 'Tắt hình nền động', 'thoat:');
  thanh.setMenu(menu);
  ngheChuot();
  if (!duocDungPhim()) hoiQuyen(); else nghePhim();
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(3, dk, 'nhip:', null, true);
}
function run() { try { batDau(); ghi('da chay, so man hinh ' + cacCuaSo.length); } catch (e) { ghi('LOI ' + e); } }
function reopen() { try { batDau(); } catch (e) { ghi('LOI ' + e); } }
EOJ
osacompile -l JavaScript -s -o "$APP" "$JS" 2>&1 | grep -v "replacing existing signature" || true
LOG="$DIR/hinh-nen-dong.log"
if [ -d "$APP" ]; then
  /usr/libexec/PlistBuddy -c "Add :LSUIElement bool true" "$APP/Contents/Info.plist" >/dev/null 2>&1 && codesign --force --sign - "$APP" >/dev/null 2>&1
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP" >/dev/null 2>&1
  B=$(ls "$APP/Contents/MacOS" 2>/dev/null | head -1)
  BIN="$APP/Contents/MacOS/${B:-applet}"
  : > "$LOG"
  cat > "$AGENT" <<EOA
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>vn.hinhnenmai.hinhnendong</string>
  <key>ProgramArguments</key><array><string>$BIN</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>LimitLoadToSessionType</key><string>Aqua</string>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict></plist>
EOA
  launchctl bootout "gui/$UID_NAY/vn.hinhnenmai.hinhnendong" 2>/dev/null || true
  launchctl bootout "gui/$UID_NAY" "$AGENT" 2>/dev/null || true
  sleep 1
  launchctl bootstrap "gui/$UID_NAY" "$AGENT" 2>/dev/null || launchctl load -w "$AGENT" 2>/dev/null || true
  launchctl kickstart "gui/$UID_NAY/vn.hinhnenmai.hinhnendong" 2>/dev/null || true
  for i in 1 2 3 4 5 6 7 8 9 10; do pgrep -f "HinhNenCuaMai.app/Contents/MacOS" >/dev/null 2>&1 && break; sleep 1; done
  pgrep -f "HinhNenCuaMai.app/Contents/MacOS" >/dev/null 2>&1 || open -n -g "$APP" 2>/dev/null
  echo "Đã bật hình nền động."
else
  echo "LỖI: không tạo được ứng dụng hình nền động (chụp màn hình cửa sổ này gửi Claude)."
fi

echo ""
echo "XONG. Hình nền và màn hình khoá Mac sẽ đổi ảnh thật mỗi 2 giờ, theo mùa. Ảnh đầu tiên hiện sau vài giây."
echo "Đang kiểm tra hình nền động (20 giây)..."
sleep 20
if pgrep -f 'HinhNenCuaMai.app/Contents/MacOS' >/dev/null 2>&1; then echo "KIỂM TRA: hình nền động ĐANG CHẠY."; else echo "KIỂM TRA: hình nền động KHÔNG CHẠY (chụp màn hình cửa sổ này gửi Claude)."; echo "--- nhật ký lỗi ---"; grep -m 3 -E "reason:|Terminating app|HinhNen:" "$LOG" 2>/dev/null; grep -m 1 -A 12 "Last Exception Backtrace\|First throw call stack" "$LOG" 2>/dev/null | head -14; fi
echo "Nhấp vào chỗ trống trên màn hình nền để chơi: 4 lần đổi hình, 5 lần đổi hiệu ứng."
echo "Phím tắt: Control + Option + → đổi hình, Control + Option + E đổi hiệu ứng, Control + Option + P bấm chơi."
echo "Nếu macOS hỏi quyền Trợ năng cho HinhNenCuaMai, bật lên để dùng phím tắt."
echo "Bạn có thể đóng cửa sổ Terminal này."
