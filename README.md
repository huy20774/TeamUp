# TEAMUP — Find Your Team

Nền tảng ghép đội, lập lịch chơi và khám phá sân thể thao tại TP.HCM (Bóng đá, Cầu lông, Bóng rổ, Bóng chuyền, Tennis, Pickleball).

## Cấu trúc thư mục (Bước 1)

```text
TeamUp/
├── index.html          # Khung giao diện, SEO/Open Graph, modal & drawer
├── style.css           # Màu thương hiệu Navy (#161B64) + Pink (#FF2E63), Store mới, Radar map
├── app.js              # Logic giao diện & nơi điền URL Cloudflare Worker (TEAMUP_CONFIG.API_BASE_URL)
├── data/
│   ├── venues.json     # 18 sân thể thao (chỉnh sửa/bổ sung trực tiếp tại đây)
│   └── products.json   # 31 dụng cụ & trường affiliateUrl/dealLabel/partnerName/expiredAt
└── assets/
    └── images/
        ├── favicon.svg
        └── og-image.png  # Ảnh preview 1200x630 khi share link lên Zalo/Messenger
```

## Chạy thử trên máy tính
Vì `app.js` dùng `fetch('./data/venues.json')`, hãy mở bằng **VS Code Live Server** (không mở trực tiếp `file://`) hoặc đẩy thẳng lên **GitHub Pages**.

## Bước 2 tiếp theo
Tạo backend **Cloudflare Worker + Cloudflare D1** và dán URL vào `TEAMUP_CONFIG.API_BASE_URL` trong `app.js` để đồng bộ buổi chơi & bình luận giữa nhiều người dùng thật.
