#!/bin/bash
# Hình nền của Mai: đổi ảnh nền Mac (và màn hình khoá) bằng ảnh chụp thật mỗi 5 phút, theo mùa và theo giờ (tối là trời sao, vũ trụ).
# Ảnh lấy từ Wikimedia Commons (ảnh tự do). Không tốn token, không cần cài thêm gì.
# Gỡ bỏ: chạy lại script này với chữ "go":  bash cai-man-hinh-khoa-mac.sh go
# Không dùng set -e: một bước lỗi không được làm dừng cả phần cài hình nền động
DIR="$HOME/Library/Application Support/HinhNenMai"
PLIST="$HOME/Library/LaunchAgents/vn.hinhnenmai.doianh.plist"
UID_NAY=$(id -u)

if [ "$1" = "go" ]; then
  # Gỡ sạch mọi bản cũ: tắt app, xoá app, xoá phần tự chạy, xoá quyền Trợ năng đã hỏi. Giữ nguyên ảnh nền đang có.
  pkill -x Plash 2>/dev/null || true
  for L in vn.hinhnenmai.doianh vn.hinhnenmai.hinhnendong; do
    launchctl bootout "gui/$UID_NAY/$L" 2>/dev/null || true
    launchctl bootout "gui/$UID_NAY" "$HOME/Library/LaunchAgents/$L.plist" 2>/dev/null || true
    rm -f "$HOME/Library/LaunchAgents/$L.plist"
  done
  pkill -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true
  sleep 1
  pkill -9 -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true
  for f in "$HOME/Applications/"H*Mai.app; do
    [ -e "$f" ] || continue
    ID=$(defaults read "$f/Contents/Info" CFBundleIdentifier 2>/dev/null)
    [ -n "$ID" ] && tccutil reset Accessibility "$ID" >/dev/null 2>&1
    rm -rf "$f"
  done
  tccutil reset Accessibility com.apple.ScriptEditor.id.HinhNenCuaMai >/dev/null 2>&1
  # Giữ ảnh nền hiện tại: chép nó ra chỗ khác rồi mới xoá thư mục
  for a in "$DIR"/khoa-*.jpg "$DIR"/anh-*.jpg; do [ -e "$a" ] && cp "$a" "$HOME/Pictures/Hinh-nen-giu-lai.jpg" && GIU="$HOME/Pictures/Hinh-nen-giu-lai.jpg"; done
  rm -rf "$DIR"
  [ -n "$GIU" ] && osascript -l JavaScript -e 'ObjC.import("AppKit"); function run(a){var u=$.NSURL.fileURLWithPath(a[0]);var ws=$.NSWorkspace.sharedWorkspace;var sc=$.NSScreen.screens;for(var i=0;i<sc.count;i++){ws.setDesktopImageURLForScreenOptionsError(u,sc.objectAtIndex(i),$({}),null)}}' "$GIU" >/dev/null 2>&1
  if pgrep -f 'HinhNenCuaMai.app/Contents/MacOS' >/dev/null 2>&1; then echo "KIỂM TRA: vẫn còn chạy (chụp màn hình gửi Claude)."; else echo "ĐÃ GỠ SẠCH. Không còn hình nền động, không còn hộp hỏi quyền Trợ năng. Ảnh nền hiện tại được giữ lại."; fi
  exit 0
fi

mkdir -p "$DIR" "$HOME/Library/LaunchAgents"

cat > "$DIR/doi-anh.sh" <<'EOS'
#!/bin/bash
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
if [ "$GIO" -ge 19 ] || [ "$GIO" -lt 5 ]; then NHOM=dem; TUKHOA=("${DEM[@]}" "${DEM[@]}" "${MUA[@]}");
else NHOM=ngay$((THANG==12||THANG<=2?1:THANG<=5?2:THANG<=8?3:4)); TUKHOA=("${CHUNG[@]}" "${MUA[@]}" "${MUA[@]}" "${MUA[@]}"); fi
dat_anh() { osascript -l JavaScript -e 'ObjC.import("AppKit"); function run(a){var u=$.NSURL.fileURLWithPath(a[0]);var ws=$.NSWorkspace.sharedWorkspace;var sc=$.NSScreen.screens;for(var i=0;i<sc.count;i++){ws.setDesktopImageURLForScreenOptionsError(u,sc.objectAtIndex(i),$({}),null)}}' "$1"; echo "$1" > "$DIR/anh-dang-dung.txt"; }
# Đổi 5 phút một lần: dùng lại ảnh đã tải (cùng mùa, cùng ngày/đêm) để đỡ tốn mạng, thỉnh thoảng tải thêm ảnh mới
DANG=$(cat "$DIR/anh-dang-dung.txt" 2>/dev/null)
KHO=(); for f in "$DIR"/anh-"$NHOM"-*.jpg; do [ -e "$f" ] && [ "$f" != "$DANG" ] && KHO+=("$f"); done
if [ ${#KHO[@]} -ge 12 ] && [ $((RANDOM % 5)) -ne 0 ]; then dat_anh "${KHO[$RANDOM % ${#KHO[@]}]}"; exit 0; fi
TK="${TUKHOA[$RANDOM % ${#TUKHOA[@]}]}"
TKMA=$(printf '%s' "$TK" | sed 's/ /%20/g')
URL="https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=40&prop=imageinfo&iiprop=url%7Csize&iiurlwidth=3456&gsrsearch=incategory%3AFeatured_pictures_on_Wikimedia_Commons%20${TKMA}"
JSON=$(curl -fsSL -m 30 -A "HinhNenMai/1.0 (personal wallpaper)" "$URL")
ANH=$(osascript -l JavaScript -e 'function run(a){try{var p=JSON.parse(a[0]).query.pages.filter(function(x){var i=x.imageinfo&&x.imageinfo[0];return i&&i.thumburl&&i.width>i.height*1.2&&i.width>=2000});if(!p.length)return "";return p[Math.floor(Math.random()*p.length)].imageinfo[0].thumburl}catch(e){return ""}}' "$JSON" 2>/dev/null)
TEP="$DIR/anh-$NHOM-$(date +%s)$RANDOM.jpg"
if [ -n "$ANH" ] && curl -fsSL -m 120 -A "HinhNenMai/1.0 (personal wallpaper)" -o "$TEP" "$ANH" && [ -s "$TEP" ]; then
  dat_anh "$TEP"
else
  rm -f "$TEP"
  [ ${#KHO[@]} -gt 0 ] && dat_anh "${KHO[$RANDOM % ${#KHO[@]}]}"
fi
# Giữ tối đa 60 ảnh
ls -t "$DIR"/anh-*.jpg 2>/dev/null | tail -n +61 | while read -r f; do [ "$f" != "$(cat "$DIR/anh-dang-dung.txt" 2>/dev/null)" ] && rm -f "$f"; done
EOS
chmod +x "$DIR/doi-anh.sh"

cat > "$PLIST" <<EOP
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>vn.hinhnenmai.doianh</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$DIR/doi-anh.sh</string></array>
  <key>StartInterval</key><integer>300</integer>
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
pkill -x Plash 2>/dev/null || true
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
// Lớp hiệu ứng trong suốt (tuyết, lá, cánh hoa...) nằm trên ảnh nền tĩnh, dưới các biểu tượng.
// Không xin quyền gì, không tự mở lại. Chỉ đọc vị trí chuột và nút chuột (việc này macOS không cần hỏi quyền).
function ghi(t) { try { $.NSLog('HinhNen: ' + t); } catch (e) {} }
try { ObjC.import('CoreGraphics'); } catch (e) {}
var DIA_CHI = 'https://ngocmai200301-blip.github.io/hinh-nen/hieu-ung-nen.html?t=' + Date.now();
var MUC_NEN = -2147483628;
try { MUC_NEN = $.CGWindowLevelForKey(2); } catch (e) {}
var cacCuaSo = [], cacKhung = [], cacWeb = [], dk = null, thanh = null;
var TEP_DOI_ANH = $.NSHomeDirectory().js + '/Library/Application Support/HinhNenMai/doi-anh.sh';
var cu = { x: -1, y: -1, b: 0, k: -1 }, bamNen = false, demNhap = 0, lanNhapCuoi = 0;
function goiTrang(k, ma) { try { if (cacWeb[k]) cacWeb[k].evaluateJavaScriptCompletionHandler(ma, null); } catch (e) { ghi('js ' + e); } }
function doiAnhNgay() {
  try {
    if (!$.NSFileManager.defaultManager.fileExistsAtPath(TEP_DOI_ANH)) return;
    $.NSTask.launchedTaskWithLaunchPathArguments('/bin/bash', $([TEP_DOI_ANH, 'ngay']));
  } catch (e) { ghi('doi anh ' + e); }
}
function doiHieuUng() { for (var k = 0; k < cacWeb.length; k++) goiTrang(k, 'window.__doiHieuUng&&__doiHieuUng()'); }
// Nhấp có rơi vào chỗ trống của màn hình nền không (không có cửa sổ nào che)
function laChoTrong(p) {
  try {
    var ds = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1 | 16, 0)));
    if (!ds || !ds.length) throw 'rong';
    var cao = $.NSScreen.screens.objectAtIndex(0).frame.size.height, x = p.x, y = cao - p.y;
    for (var i = 0; i < ds.length; i++) {
      var w = ds[i], b = w.kCGWindowBounds;
      if (!b || w.kCGWindowLayer !== 0 || w.kCGWindowAlpha === 0 || b.Width < 40 || b.Height < 40) continue;
      if (x >= b.X && x < b.X + b.Width && y >= b.Y && y < b.Y + b.Height) return false;
    }
    return true;
  } catch (e) {
    try { return $.NSWorkspace.sharedWorkspace.frontmostApplication.bundleIdentifier.js === 'com.apple.finder'; } catch (e2) { return false; }
  }
}
function an(f) { return function () { try { f(); } catch (e) { ghi('loi ' + e); } }; }
ObjC.registerSubclass({
  name: 'MaiHieuUng', superclass: 'NSObject',
  methods: {
    'thoat:': { types: ['void', ['id']], implementation: an(function () { $.NSApplication.sharedApplication.terminate(null); }) },
    'nhip:': { types: ['void', ['id']], implementation: an(function () {
      for (var k = 0; k < cacCuaSo.length; k++) {
        var f = cacCuaSo[k].frame, kh = cacKhung[k];
        if (f.size.height !== kh.size.height || f.size.width !== kh.size.width || f.origin.y !== kh.origin.y || f.origin.x !== kh.origin.x) cacCuaSo[k].setFrameDisplay(kh, true);
      }
    }) },
    'doiAnh:': { types: ['void', ['id']], implementation: an(function () { doiAnhNgay(); }) },
    'doiHieuUng:': { types: ['void', ['id']], implementation: an(function () { doiHieuUng(); }) },
    // 30 lần mỗi giây: gửi vị trí chuột cho hiệu ứng, đếm số lần nhấp trên màn hình nền
    'chuot:': { types: ['void', ['id']], implementation: an(function () {
      var p = $.NSEvent.mouseLocation, b = $.NSEvent.pressedMouseButtons & 1, k = -1, bay = Date.now();
      for (var i = 0; i < cacKhung.length; i++) { var kh = cacKhung[i]; if (p.x >= kh.origin.x && p.x < kh.origin.x + kh.size.width && p.y >= kh.origin.y && p.y < kh.origin.y + kh.size.height) { k = i; break; } }
      if (b && !cu.b) {
        bamNen = k >= 0 && laChoTrong(p);
        if (bamNen) { demNhap = bay - lanNhapCuoi < 600 ? demNhap + 1 : 1; lanNhapCuoi = bay; }
      }
      if (!b && demNhap && bay - lanNhapCuoi > 700) {
        if (demNhap === 4) doiAnhNgay(); else if (demNhap >= 5) doiHieuUng();
        demNhap = 0;
      }
      if (p.x === cu.x && p.y === cu.y && b === cu.b) return;
      if (cu.k >= 0 && cu.k !== k) goiTrang(cu.k, 'window.__chuotNen&&__chuotNen(-1,-1,0,0)');
      if (k >= 0) {
        var kh2 = cacKhung[k], x = Math.round(p.x - kh2.origin.x), y = Math.round(kh2.origin.y + kh2.size.height - p.y);
        goiTrang(k, 'window.__chuotNen&&__chuotNen(' + x + ',' + y + ',' + b + ',' + (bamNen ? 1 : 0) + ')');
      }
      if (!b) bamNen = false;
      cu = { x: p.x, y: p.y, b: b, k: k };
    }) }
  }
});
function batDau() {
  if (cacCuaSo.length) return;
  $.NSApplication.sharedApplication.setActivationPolicy(1);
  dk = $.MaiHieuUng.alloc.init;
  var mh = $.NSScreen.screens;
  for (var i = 0; i < mh.count; i++) {
    var khung = mh.objectAtIndex(i).frame;
    var c = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer(khung, 0, 2, false);
    c.setLevel(MUC_NEN);
    c.setCollectionBehavior(1 | 16 | 64);
    c.setIgnoresMouseEvents(true);
    c.setReleasedWhenClosed(false);
    c.setHasShadow(false);
    c.setOpaque(false);
    c.setBackgroundColor($.NSColor.clearColor);
    var cfg = $.WKWebViewConfiguration.alloc.init;
    var w = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0, 0, khung.size.width, khung.size.height), cfg);
    // Nền trong suốt. Nếu không làm được thì không hiện cửa sổ, để không che ảnh nền bằng màu trắng.
    var trongSuot = false;
    try { w.setValueForKey($.NSNumber.numberWithBool(false), 'drawsBackground'); trongSuot = !w.valueForKey('drawsBackground').boolValue; } catch (e) { ghi('nen ' + e); }
    if (!trongSuot) { ghi('khong lam trong suot duoc, bo qua man hinh ' + i); continue; }
    w.setAutoresizingMask(18);
    c.setContentView(w);
    w.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(DIA_CHI)));
    c.orderBack(null);
    c.setFrameDisplay(khung, true);
    cacCuaSo.push(c); cacKhung.push(khung); cacWeb.push(w);
  }
  thanh = $.NSStatusBar.systemStatusBar.statusItemWithLength(-1);
  thanh.button.setTitle('❄︎');
  var menu = $.NSMenu.alloc.init;
  [['Đổi ảnh nền ngay', 'doiAnh:'], ['Đổi hiệu ứng khác', 'doiHieuUng:'], ['Tắt hiệu ứng trên hình nền', 'thoat:']].forEach(function (mm) {
    var m = $.NSMenuItem.alloc.initWithTitleActionKeyEquivalent(mm[0], mm[1], '');
    m.setTarget(dk); menu.addItem(m);
  });
  thanh.setMenu(menu);
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(3, dk, 'nhip:', null, true);
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(1 / 30, dk, 'chuot:', null, true);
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
  echo "Đã bật lớp hiệu ứng trên hình nền."
else
  echo "LỖI: không tạo được ứng dụng hình nền động (chụp màn hình cửa sổ này gửi Claude)."
fi

echo ""
echo "XONG. Hình nền và màn hình khoá Mac sẽ đổi ảnh thật mỗi 5 phút, theo mùa. Ảnh đầu tiên hiện sau vài giây."
echo "Đang kiểm tra (20 giây)..."
sleep 20
if pgrep -f 'HinhNenCuaMai.app/Contents/MacOS' >/dev/null 2>&1; then echo "KIỂM TRA: hiệu ứng trên hình nền ĐANG CHẠY."; else echo "KIỂM TRA: hiệu ứng KHÔNG CHẠY (chụp màn hình cửa sổ này gửi Claude)."; echo "--- nhật ký lỗi ---"; grep -m 3 -E "reason:|Terminating app|HinhNen:" "$LOG" 2>/dev/null; grep -m 1 -A 12 "Last Exception Backtrace\|First throw call stack" "$LOG" 2>/dev/null | head -14; fi
echo "Trên màn hình nền: di chuột, nhấp, giữ chuột, kéo chuột để chơi với hiệu ứng. Nhấp nhanh 4 lần: ảnh khác. Nhấp nhanh 5 lần: hiệu ứng khác."
echo "Biểu tượng ❄︎ trên thanh menu: Đổi ảnh nền ngay, Đổi hiệu ứng khác, Tắt hiệu ứng."
echo "Bạn có thể đóng cửa sổ Terminal này."
