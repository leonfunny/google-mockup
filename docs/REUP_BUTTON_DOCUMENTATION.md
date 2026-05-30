# Product Feed - Nút REUP Documentation

## Overview

Nút **REUP** trong trang Product Feed (`/product-feed`) có chức năng **tải lại (re-upload) ảnh sản phẩm** từ các nguồn khác nhau lên hệ thống IdoSell (marketplace chính).

---

## Vị trí nút REUP

### 1. REUP toàn bộ (Header)
```
┌─────────────────────────────────────────────────────────────┐
│  [Search] [Category] [Filter] [Refresh] [Reup Images ▼]    │
│                                          └── Dropdown:     │
│                                              • Marketplace  │
│                                              • GC Images    │
└─────────────────────────────────────────────────────────────┘
```

### 2. REUP từng sản phẩm (Per Product)
```
┌─────────────────────────────────────────────────────────────┐
│  Product: 552143 - Botki Ariadne                            │
│  ┌──────────────────┐   ┌──────────────────┐               │
│  │ Marketplace      │ → │ GC Images        │               │
│  │ [img] [img]      │   │ [img] [img]      │               │
│  │ [Reup]           │   │                  │               │
│  └──────────────────┘   └──────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

---

## Chức năng

### Source Images (Nguồn ảnh)

| Option | Giá trị | Mô tả |
|--------|---------|-------|
| **Marketplace images** | `source_images = 1` | Lấy ảnh từ cột Marketplace (IdoSell gốc) |
| **GC Images** | `source_images = 2` | Lấy ảnh từ Google Cloud Storage |

### Quy trình xử lý

```
1. Chọn sản phẩm (checkbox)
2. Click "Reup Images" → Chọn nguồn ảnh
   │
   ├─> Marketplace images: Lấy từ product.marketplace_images
   │
   └─> GC Images: Lấy từ product.gc_images
   │
   ▼
3. [Optional] Fal AI Upscale
   - Nếu checkbox "Fal AI" được bật
   - Ảnh được upscale bằng Fal AI service
   - Đợi tối đa 20 giây để hoàn thành
   │
   ▼
4. Phân loại ảnh theo type
   - type 1: Ảnh gallery (thêm vào cuối)
   - type 2: Ảnh chính (thêm vào đầu)
   - type 3: Ảnh chính (thêm vào đầu)
   - type 4: Ảnh auction (Allegro)
   - type 5: Ảnh group
   - type 6: Ảnh icon
   │
   ▼
5. Upload lên IdoSell
   - Gọi IAI API: uploadProductsPicturesByUrl()
   - Xử lý theo chunks (5 sản phẩm/lần)
   - Xóa ảnh cũ trước khi upload ảnh mới
   │
   ▼
6. Cập nhật trạng thái
   - product.image_status = 2 (Completed)
```

---

## API Endpoints

### Frontend → Backend
```javascript
// Vuex Action
this.$store.dispatch("ProductFeed/reupIaiImages", {
    products: this.selected,      // Array of selected products
    falAi: this.falAi,            // Boolean - use Fal AI upscale?
    source_images: source_images   // 1 = Marketplace, 2 = GCS
});

// API Call
POST /product-feed/reup-iai-images
```

### Backend → IdoSell
```php
$iai = new IaiApiConnector;
$iai->uploadProductsPicturesByUrl($chunk, true);
```

---

## Shein Marketplace

Khi marketplace = "Shein", REUP hoạt động khác:

```javascript
axios.post("/shein-product/update-images", {
    products: this.selected,
    source_images: source_images
});
```

---

## Cách sử dụng

### Bước 1: Chọn sản phẩm
- Tick checkbox ở cột đầu tiên của mỗi sản phẩm cần reup
- Hoặc dùng "Select All" để chọn tất cả

### Bước 2: Chuẩn bị ảnh (tùy chọn)
- **Cột Marketplace**: Ảnh gốc từ IdoSell
- **Cột GC Images**: Ảnh đã xử lý/chỉnh sửa trong Google Cloud Storage

### Bước 3: Chọn nguồn ảnh
- Click nút **"Reup [Marketplace] Images"** ở header
- Chọn một trong hai:
  - **Marketplace images**: Upload ảnh từ cột trái
  - **GC Images**: Upload ảnh từ cột phải (GCS)

### Bước 4: Fal AI Upscale (tùy chọn)
- Tick checkbox **"Fal AI"** trước khi click Reup
- Ảnh sẽ được upscale tự động (tăng chất lượng/độ phân giải)

### Bước 5: Đợi xử lý
- Loading indicator hiển thị
- Thông báo thành công + âm thanh khi hoàn tất

---

## Image Types (Loại ảnh)

Mỗi ảnh có thể được gán nhiều types:

| Type ID | Tên | Mô tả |
|---------|-----|-------|
| 1 | Gallery | Ảnh gallery sản phẩm (thêm vào cuối) |
| 2 | Main | Ảnh chính (thêm vào đầu) |
| 3 | Primary | Ảnh chính (thêm vào đầu) |
| 4 | Auction | Ảnh cho Allegro auction |
| 5 | Group | Ảnh nhóm sản phẩm |
| 6 | Icon | Ảnh icon/thumbnail |

---

## Lưu ý quan trọng

1. **Xóa ảnh cũ**: Khi REUP, tất cả ảnh cũ của sản phẩm trên IdoSell sẽ bị XÓA trước khi upload ảnh mới

2. **Chunk Processing**: Xử lý 5 sản phẩm cùng lúc để tránh timeout

3. **Fal AI timeout**: Upscale có thể mất đến 20 giây/ảnh

4. **Image Status**: Sau khi reup thành công:
   - `image_status = 2` (Completed)

---

## Code References

| File | Mô tả |
|------|-------|
| `/resources/js/components/Marketing/ProductFeed.vue:694` | Frontend reupIaiImages function |
| `/resources/js/store/modules/ProductFeed.js:10` | Vuex action |
| `/app/Http/Controllers/StudioProductImageController.php:2040` | Backend controller |
| `/routes/api.php:1411` | API route |

---

## Ví dụ UI Flow

```
1. Mở /product-feed
2. Tìm sản phẩm cần update ảnh
3. Tick checkbox sản phẩm
4. [Tùy chọn] Tick "Fal AI" để upscale
5. Click "Reup Images" → "GC Images"
6. Đợi loading
7. ✓ Success! Ảnh đã được upload lên IdoSell
```
