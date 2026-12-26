#!/bin/bash
# Hình nền của Mai: đổi ảnh nền Mac (và màn hình khoá) bằng ảnh chụp thật mỗi 2 giờ, theo mùa và theo giờ (tối là trời sao, vũ trụ).
# Ảnh lấy từ Wikimedia Commons (ảnh tự do). Không tốn token, không cần cài thêm gì.
# Gỡ bỏ: chạy lại script này với chữ "go":  bash cai-man-hinh-khoa-mac.sh go
set -e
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
launchctl bootstrap "gui/$UID_NAY" "$PLIST"
# Hình nền động thật sự: nằm sau các biểu tượng màn hình, phủ kín cả phần tai thỏ, tự chạy khi mở máy.
# Biểu tượng trên thanh menu: "Bấm chơi với hình nền", "Hình nền khác", "Hiệu ứng khác", "Tắt hình nền động".
APP="$HOME/Applications/HinhNenCuaMai.app"
AGENT="$HOME/Library/LaunchAgents/vn.hinhnenmai.hinhnendong.plist"
# Tắt và xoá hẳn mọi bản cũ (bản mở cửa sổ web), kể cả biểu tượng trong Dock
launchctl bootout "gui/$UID_NAY" "$AGENT" 2>/dev/null || true
pkill -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true
sleep 1
pkill -9 -f 'Applications/H.*Mai\.app/Contents/MacOS' 2>/dev/null || true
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
var LINK = 'https://ngocmai200301-blip.github.io/hinh-nen/';
var MUC_NEN = -2147483628, MUC_CHOI = -2147483607;
try { ObjC.import('CoreGraphics'); MUC_NEN = $.CGWindowLevelForKey(2); MUC_CHOI = $.CGWindowLevelForKey(3) + 1; } catch (e) {}
var cacCuaSo = [], cacWeb = [], dangChoi = false, dk = null, mucChoi = null, thanh = null;
function chayJs(ma) { cacWeb.forEach(function (w) { try { w.evaluateJavaScriptCompletionHandler(ma, null); } catch (e) {} }); }
function datCheDo(choi) {
  dangChoi = choi;
  cacCuaSo.forEach(function (c, i) {
    c.setLevel(choi ? MUC_CHOI : MUC_NEN);
    c.setIgnoresMouseEvents(!choi);
    if (choi && i === 0) { c.makeKeyAndOrderFront(null); c.makeFirstResponder(cacWeb[0]); }
    else c.orderBack(null);
  });
  if (choi) $.NSApplication.sharedApplication.activateIgnoringOtherApps(true);
  chayJs("document.documentElement.classList.toggle('plash-is-browsing-mode'," + (choi ? 'true' : 'false') + ")");
  if (mucChoi) mucChoi.setTitle(choi ? 'Xong, cho hình nền về sau biểu tượng' : 'Bấm chơi với hình nền');
}
ObjC.registerSubclass({
  name: 'MaiDieuKhien', superclass: 'NSObject',
  methods: {
    'choi:': { types: ['void', ['id']], implementation: function () { datCheDo(!dangChoi); } },
    'khac:': { types: ['void', ['id']], implementation: function () { chayJs("document.getElementById('bSau').click()"); } },
    'hieuUng:': { types: ['void', ['id']], implementation: function () { chayJs("document.dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true}))"); } },
    'thoat:': { types: ['void', ['id']], implementation: function () { $.NSApplication.sharedApplication.terminate(null); } }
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
function batDau() {
  if (cacCuaSo.length) return;
  var app = $.NSApplication.sharedApplication;
  app.setActivationPolicy(1);
  dk = $.MaiDieuKhien.alloc.init;
  var mh = $.NSScreen.screens;
  for (var i = 0; i < mh.count; i++) {
    var khung = mh.objectAtIndex(i).frame;
    var c = $[LOP].alloc.initWithContentRectStyleMaskBackingDefer(khung, 0, 2, false);
    c.setLevel(MUC_NEN);
    c.setCollectionBehavior(1 | 16 | 64);
    c.setIgnoresMouseEvents(true);
    c.setReleasedWhenClosed(false);
    c.setBackgroundColor($.NSColor.blackColor);
    var cfg = $.WKWebViewConfiguration.alloc.init;
    try { cfg.setMediaTypesRequiringUserActionForPlayback(0); } catch (e) {}
    var w = $.WKWebView.alloc.initWithFrameConfiguration(c.contentView.bounds, cfg);
    w.setAutoresizingMask(18);
    c.contentView.addSubview(w);
    w.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(LINK)));
    c.orderBack(null);
    cacCuaSo.push(c); cacWeb.push(w);
  }
  thanh = $.NSStatusBar.systemStatusBar.statusItemWithLength(-1);
  thanh.retain;
  thanh.button.setTitle('🌄');
  var menu = $.NSMenu.alloc.init;
  mucChoi = themMuc(menu, 'Bấm chơi với hình nền', 'choi:');
  themMuc(menu, 'Hình nền khác', 'khac:');
  themMuc(menu, 'Hiệu ứng khác', 'hieuUng:');
  menu.addItem($.NSMenuItem.separatorItem);
  themMuc(menu, 'Tắt hình nền động', 'thoat:');
  thanh.setMenu(menu);
}
function run() { batDau(); }
function reopen() { if (!cacCuaSo.length) batDau(); }
EOJ
osacompile -l JavaScript -s -o "$APP" "$JS" >/dev/null 2>&1 || true
if [ -d "$APP" ]; then
  /usr/libexec/PlistBuddy -c "Add :LSUIElement bool true" "$APP/Contents/Info.plist" >/dev/null 2>&1 && codesign --force --sign - "$APP" >/dev/null 2>&1 || true
  cat > "$AGENT" <<EOA
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>vn.hinhnenmai.hinhnendong</string>
  <key>ProgramArguments</key><array><string>/usr/bin/open</string><string>-g</string><string>$APP</string></array>
  <key>RunAtLoad</key><true/>
</dict></plist>
EOA
  launchctl bootout "gui/$UID_NAY" "$AGENT" 2>/dev/null || true
  launchctl bootstrap "gui/$UID_NAY" "$AGENT" 2>/dev/null || open -g "$APP"
  echo "Đã bật hình nền động."
else
  echo "Không tạo được hình nền động trên máy này. Ảnh nền thật vẫn được đặt."
fi

echo ""
echo "XONG. Hình nền và màn hình khoá Mac sẽ đổi ảnh thật mỗi 2 giờ, theo mùa. Ảnh đầu tiên hiện sau vài giây."
echo "Hình nền động nằm sau các biểu tượng và tự chạy khi mở máy. Bấm biểu tượng 🌄 trên thanh menu để chơi với hình nền, đổi hình hoặc tắt."
echo "Bạn có thể đóng cửa sổ Terminal này."
