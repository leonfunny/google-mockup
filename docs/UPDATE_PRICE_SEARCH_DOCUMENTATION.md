# Update Price - Search Functions Documentation

## Overview

Trang **Update Price** (`/updateprice/`) cho phép tìm kiếm sản phẩm theo nhiều cách khác nhau để cập nhật giá.

**URL:** `https://rftools.royalfashion.pl/updateprice/`

---

## Search Types

### 1. Search by ID (By ID)

**Button:** `By ID` (màu xanh primary)

**Mô tả:** Tìm kiếm sản phẩm theo Product ID (số nguyên)

**API Endpoint:**
```
POST /api/product/updateprice/search/id/{product_id}
```

**Logic Backend:**
```php
case 'id':
    preg_match('/\D/', $searchtext, $output_array);
    if(count($output_array) > 0){
        // Lỗi nếu có ký tự không phải số
        $fault_message = "Wrong searching text";
    }else{
        $products = [Product::init($searchtext)];
    }
    break;
```

**Ví dụ:**
- Input: `553730`
- Kết quả: Trả về 1 sản phẩm với ID = 553730

---

### 2. Search by Name (By Nazwa)

**Button:** `By Nazwa` (màu indigo)

**Mô tả:** Tìm kiếm sản phẩm theo tên (yêu cầu tối thiểu 4 ký tự)

**API Endpoint:**
```
POST /api/product/updateprice/search/name/{search_text}
```

**Logic Backend:**
```php
case 'name':
    $products = Product::where('name','like','%'.$searchtext.'%')
        ->where('code','not like','%OUTLET%')
        ->with('pictures')
        ->get();

    // Nếu không tìm thấy trong DB local, tìm trên IAI
    if(count($products) == 0){
        $product_codes = (new IaiSoapRequest)->getProductByCodePart($searchtext)->results;
        // ...
    }
    break;
```

**Validation:**
- Minimum 4 ký tự
- Maximum 100 kết quả

---

### 3. Search by Code (By code)

**Button:** `By code` (màu mặc định)

**Mô tả:** Tìm kiếm sản phẩm theo mã sản phẩm (product code)

**API Endpoint:**
```
POST /api/product/updateprice/search/code/{search_text}
```

**Logic Backend:**
```php
case 'code':
    $products = Product::where('code','like','%'.$searchtext.'%')
        ->where('code','not like','%OUTLET%')
        ->with('pictures')
        ->get();

    // Nếu không tìm thấy trong DB, tìm trên IAI SOAP
    if(count($products) == 0){
        $product_codes = (new IaiSoapRequest)->getProductByCodePart($searchtext)->results;
        foreach ($product_codes as $product_code) {
            array_push($products, Product::init($product_code->productId));
        }
    }
    break;
```

**Ví dụ:**
- Input: `RF-1234`
- Kết quả: Tất cả sản phẩm có code chứa "RF-1234"

---

### 4. Search by IDs (By IDs)

**Button:** `By IDs` (màu secondary)

**Mô tả:** Tìm kiếm nhiều sản phẩm cùng lúc bằng danh sách ID, phân cách bằng dấu `;`

**API Endpoint:**
```
POST /api/product/updateprice/search/ids/{id1;id2;id3}
```

**Logic Backend:**
```php
case 'ids':
    $products = [];
    $search_ids = explode(';', $searchtext);
    foreach ($search_ids as $search_id) {
        array_push($products, Product::init($search_id));
    }
    break;
```

**Ví dụ:**
- Input: `553730;553731;553732`
- Kết quả: Trả về 3 sản phẩm với các ID tương ứng

---

### 5. Search by Product Group (By Product Group)

**Button:** `By Product Group` (màu purple)

**Mô tả:** Tìm kiếm theo nhóm sản phẩm (Product Group)

**API Endpoint:**
```
POST /api/product/updateprice/search-product-group/{search_text}
```

**Logic Backend:**
```php
public function checkProductGroup($searchtext)
{
    $product_groups = ProductGroup::where('name','like','%'.$searchtext.'%')
        ->with('products')
        ->get();
    return response()->json(['results'=>$product_groups], 200);
}
```

**Frontend Flow:**
1. Tìm kiếm các group theo tên
2. Hiển thị danh sách groups (step = 11)
3. User chọn các group muốn update
4. Click "Search Selected Product Groups" để lấy tất cả products trong các groups đã chọn
5. Chuyển sang tìm kiếm bằng IDs

```javascript
searchSelectedProductGroup() {
    let product_ids = "";
    this.selected_groups.forEach((group) => {
        group.products.forEach((product) => {
            if (product_ids == "") product_ids = product.id;
            else product_ids = product_ids + ";" + product.id;
        });
    });
    this.$router.push({ name: "UpdatePriceSearch", params: { search: product_ids, type: "ids" } });
}
```

---

## UI Components

### Search Box
```html
<v-text-field
    :label="Search"
    outlined
    dense
    hide-details
    autocomplete="off"
    v-model="search_text"
    v-on:keyup.13="searchProduct('id')"  <!-- Enter = Search by ID -->
>
</v-text-field>
```

### Search Buttons
```html
<v-btn color="primary" @click="searchProduct('id')">By ID</v-btn>
<v-btn color="indigo" dark @click="searchProduct('name')">By Nazwa</v-btn>
<v-btn @click="searchProduct('code')">By code</v-btn>
<v-btn color="secondary" @click="searchProduct('ids')">By IDs</v-btn>
<v-btn color="purple" @click="searchProduct('product_group')">By Product Group</v-btn>
```

---

## File Locations

| Type | Path |
|------|------|
| Vue Component | `/resources/js/components/Product/UpdatePrice.vue` |
| Controller | `/app/Http/Controllers/UpdatePriceController.php` |
| Routes | `/routes/api.php` (lines 551, 1855-1873) |
| Vuex Store | `/resources/js/store/ProductPrice.js` |

---

## API Response Format

### Success Response
```json
{
    "results": [
        {
            "id": 553730,
            "code": "RF-1234-BLK",
            "name": "Product Name",
            "retail_price": 199.99,
            "strikethrough_price": 299.99,
            "pictures": [...],
            "supplier_id": 1
        }
    ]
}
```

### Error Response
```json
{
    "message": "Error message here"
}
```

---

## Error Codes

| Code | Message |
|------|---------|
| 2 | Dont find product with code: {search_text} |
| 99 | Too many product found. Try to search for more specific. ({count} products found) |
| 404 | Wrong searching type / Wrong searching text |

---

## Related Routes

```php
// Search routes
Route::post('/product/updateprice/search/{type}/{search_text}', [UpdatePriceController::class, 'checkProduct']);
Route::post('/product/updateprice/search-product-group/{search_text}', [UpdatePriceController::class, 'checkProductGroup']);

// Other update price routes
Route::post('/product/updateprice/sync_iai_price', [UpdatePriceController::class, 'pullPriceFromIai']);
Route::post('/product/updateprice/calculate_foreign', [UpdatePriceController::class, 'calculateForeignPrice']);
Route::post('/product/updateprice/check_sizes', [UpdatePriceController::class, 'checkProductSizeCompatible']);
Route::post('/product/updateprice/update', [UpdatePriceController::class, 'updatePrice']);
Route::post('/product/updateprice/references/{product_id}', [UpdatePriceController::class, 'getReferenceProducts']);
```

---

## Permissions

Requires permission: `product.updateprice`

```php
Route::middleware(['permission:product.updateprice'])->group(function () {
    // All update price routes
});
```
