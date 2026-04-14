# 🎁 TikTok Gift Panel – Ann Beoo

Real-time TikTok LIVE gift display panel. Khi ai đó gửi quà trong live của bạn, quà sẽ hiện lên bảng ngay lập tức.

## 📁 Cấu trúc
```
gift-panel/
├── server.js        ← Node.js backend (nhận quà từ TikTok)
├── package.json
├── Procfile         ← dùng cho Railway/Render
├── .gitignore
└── public/
    └── index.html   ← Web panel (giao diện)
```

---

## 🚀 DEPLOY ONLINE (Railway.app – miễn phí)

### Bước 1 – Tạo tài khoản Railway
Vào https://railway.app → Sign up bằng GitHub

### Bước 2 – Push code lên GitHub
1. Vào https://github.com/new → tạo repo mới (ví dụ: `tiktok-gift-panel`)
2. Tải GitHub Desktop: https://desktop.github.com
3. Clone repo về, copy toàn bộ thư mục `gift-panel/` vào trong repo
4. Commit & Push

### Bước 3 – Deploy trên Railway
1. Vào Railway → **New Project** → **Deploy from GitHub repo**
2. Chọn repo `tiktok-gift-panel` vừa tạo
3. Railway tự detect Node.js, nhấn **Deploy**
4. Sau khi deploy xong → vào **Settings** → **Networking** → **Generate Domain**
5. Bạn sẽ có link dạng: `https://tiktok-gift-panel-xyz.up.railway.app`

---

## 🖥️ CHẠY LOCAL (máy tính)

Cần cài Node.js: https://nodejs.org (chọn LTS)

```powershell
cd d:\AnnAutc\gift-panel
npm install
npm start
```

Sau đó mở trình duyệt: http://localhost:3000

---

## 📖 CÁCH DÙNG

1. Mở link web panel (online hoặc localhost)
2. Nhập `@username` TikTok của bạn vào ô input
3. Nhấn **Connect** (phải đang LIVE mới kết nối được)
4. Quà sẽ hiện lên realtime! 🎉

### Tính năng:
- 🎁 **Gift Feed** – tất cả quà nhận được theo thời gian thực
- 🏆 **Top Gifters** – bảng xếp hạng người gửi nhiều diamonds nhất
- 💫 **Popup notifications** – hiện popup đẹp khi nhận quà lớn
- ✨ **Float animations** – emoji bay lên khi nhận quà
- 📊 **Stats** – tổng quà, tổng diamonds, số người gửi

---

## ⚠️ Lưu ý
- Chỉ hoạt động khi bạn đang LIVE trên TikTok
- Dùng thư viện unofficial `tiktok-live-connector`
- TikTok có thể chặn kết nối nếu live dùng VPN

---

Made with ❤️ by Ann Beoo
