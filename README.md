# Aetheria Duel

Game đấu bài theo lượt chạy ngay trong trình duyệt, với 135 lá bài tự thiết kế, 5 bộ bài và trận trùm Tam Thần.

**Chơi trên web:** https://ducchuy2009.github.io/aetheria-duel/ (cần bật GitHub Pages: Settings → Pages → Deploy from a branch → `main`, thư mục `/ (root)`)

**Chơi trên máy:** tải repo về rồi mở `index.html`. Không cần cài đặt gì.

## Mã nguồn

- `cards.js`: dữ liệu bài và các bộ bài
- `engine.js`: luật đấu, hiệu ứng từng lá, máy chơi
- `app.js`, `index.html`: giao diện
- `art.js`, `art-*.js`: khung bài và tranh
- `myart.js`: thay tranh bằng ảnh riêng
- `test.js`: kiểm tra luật và cho máy tự đấu, chạy bằng `node test.js`
