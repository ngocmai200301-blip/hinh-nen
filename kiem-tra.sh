#!/bin/bash
# Kiểm tra và bật lại lớp hiệu ứng trên hình nền. Không xin quyền gì. Kết quả được chép sẵn để dán cho Claude.
UIDN=$(id -u); D="$HOME/Library/Application Support/HinhNenMai"; APP="$HOME/Applications/HinhNenCuaMai.app"
LOG="$D/hinh-nen-dong.log"; NHAN=vn.hinhnenmai.hinhnendong; KQ="$D/ket-qua-kiem-tra.txt"
mkdir -p "$D"
chay() { pgrep -f 'HinhNenCuaMai.app/Contents/MacOS' >/dev/null 2>&1; }
{
echo "== KIEM TRA HINH NEN $(date '+%d/%m %H:%M') · macOS $(sw_vers -productVersion 2>/dev/null) =="
[ -d "$APP" ] && echo "ung dung: co" || echo "ung dung: KHONG CO"
if grep -q "chuot:" "$D/hinh-nen-dong.js" 2>/dev/null; then echo "ban cai: v12"; else echo "ban cai: CU (chua co v12)"; fi
[ -f "$HOME/Library/LaunchAgents/$NHAN.plist" ] && echo "tu chay: co" || echo "tu chay: KHONG CO"
launchctl print "gui/$UIDN/$NHAN" 2>/dev/null | grep -E "state =|last exit code|runs =" | head -3
chay && echo "truoc khi sua: DANG CHAY" || echo "truoc khi sua: KHONG CHAY"
echo "-- nhat ky --"
grep -aE "HinhNen:|reason:|Terminating|xception" "$LOG" 2>/dev/null | tail -8
ls -t "$HOME/Library/Logs/DiagnosticReports/" 2>/dev/null | grep -iE "applet|HinhNen" | head -3
} > "$KQ" 2>&1
# Sửa: chưa có bản v12 thì cài v12, có rồi thì chỉ khởi động lại
if ! grep -q "chuot:" "$D/hinh-nen-dong.js" 2>/dev/null || [ ! -d "$APP" ]; then
  echo "-- dang cai ban v12 --" >> "$KQ"
  curl -fsSL "https://ngocmai200301-blip.github.io/hinh-nen/cai-man-hinh-khoa-mac.sh?v=12" | bash >> "$KQ" 2>&1
else
  launchctl kickstart -k "gui/$UIDN/$NHAN" >/dev/null 2>&1 || launchctl bootstrap "gui/$UIDN" "$HOME/Library/LaunchAgents/$NHAN.plist" >/dev/null 2>&1
  for i in 1 2 3 4 5 6 7 8 9 10; do chay && break; sleep 1; done
  chay || open -n -g "$APP" 2>/dev/null
  sleep 8
fi
{
chay && echo "SAU KHI SUA: DANG CHAY" || echo "SAU KHI SUA: KHONG CHAY"
grep -aE "HinhNen:|reason:|Terminating|xception" "$LOG" 2>/dev/null | tail -4
} >> "$KQ" 2>&1
cat "$KQ"
pbcopy < "$KQ" 2>/dev/null
echo ""
echo "Đã chép kết quả. Bạn bấm Cmd+V để dán vào tin nhắn gửi Claude."
