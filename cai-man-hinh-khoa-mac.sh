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
  rm -f "$PLIST"; rm -rf "$DIR"; rm -rf "$HOME/Applications/Hình nền của Mai.app"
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
# Ứng dụng "Hình nền của Mai": cửa sổ phủ kín màn hình, cả phần tai thỏ, bấm và chơi được. Thoát: Cmd + Q
APP="$HOME/Applications/Hình nền của Mai.app"
mkdir -p "$HOME/Applications"
rm -rf "$APP"
JS="$DIR/ung-dung.js"
cat > "$JS" <<'EOJ'
ObjC.import('Cocoa');
ObjC.import('WebKit');
var LINK = 'https://ngocmai200301-blip.github.io/hinh-nen/';
var cuaSo = null, web = null, lopCuaSo = 'NSWindow';
try {
  ObjC.registerSubclass({
    name: 'MaiCuaSo', superclass: 'NSWindow',
    methods: {
      'canBecomeKeyWindow': { types: ['bool', []], implementation: function () { return true; } },
      'canBecomeMainWindow': { types: ['bool', []], implementation: function () { return true; } }
    }
  });
  lopCuaSo = 'MaiCuaSo';
} catch (e) {}
function moCuaSo() {
  var app = $.NSApplication.sharedApplication;
  if (!cuaSo) {
    var khung = $.NSScreen.mainScreen.frame;
    cuaSo = $[lopCuaSo].alloc.initWithContentRectStyleMaskBackingDefer(khung, 0, 2, false);
    cuaSo.setLevel(25);
    cuaSo.setHidesOnDeactivate(true);
    cuaSo.setReleasedWhenClosed(false);
    cuaSo.setBackgroundColor($.NSColor.blackColor);
    var cfg = $.WKWebViewConfiguration.alloc.init;
    try { cfg.setMediaTypesRequiringUserActionForPlayback(0); } catch (e) {}
    web = $.WKWebView.alloc.initWithFrameConfiguration(cuaSo.contentView.bounds, cfg);
    web.setAutoresizingMask(18);
    cuaSo.contentView.addSubview(web);
    web.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(LINK)));
  }
  cuaSo.setFrameDisplay($.NSScreen.mainScreen.frame, true);
  cuaSo.makeKeyAndOrderFront(null);
  cuaSo.makeFirstResponder(web);
  app.activateIgnoringOtherApps(true);
}
function run() { moCuaSo(); }
function reopen() { moCuaSo(); }
EOJ
osacompile -l JavaScript -s -o "$APP" "$JS" >/dev/null 2>&1 || true
if [ -d "$APP" ] && ! defaults read com.apple.dock persistent-apps 2>/dev/null | grep -q "H%C3%ACnh%20n%E1%BB%81n\|Hình nền của Mai"; then
  defaults write com.apple.dock persistent-apps -array-add "<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>$APP</string><key>_CFURLStringType</key><integer>0</integer></dict></dict></dict>" && killall Dock 2>/dev/null || true
fi
[ -d "$APP" ] && open "$APP" || true

echo ""
echo "XONG. Hình nền và màn hình khoá Mac sẽ đổi ảnh thật mỗi 2 giờ, theo mùa. Ảnh đầu tiên hiện sau vài giây."
echo "Ứng dụng Hình nền của Mai đã nằm trong Dock: bấm vào là mở bản động phủ kín màn hình. Thoát bằng Cmd + Q."
echo "Bạn có thể đóng cửa sổ Terminal này."
