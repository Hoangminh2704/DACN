import requests
from bs4 import BeautifulSoup
import json
import random
import re
import time

BASE_URL = "https://cellphones.com.vn"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) "
                  "Chrome/120.0.0.0 Safari/537.36"
}

# ================== SCHEMA CHUNG CHO SPECS (DÙNG CHUNG PHONE / LAPTOP / ACCESSORIES) ==================

SPEC_KEYS = [
    "cpu", "gpu", "ram", "storage",
    "screenSize", "screenTech", "resolution",
    "battery", "os",
    "sim", "network",
    "rearCamera", "frontCamera",
    "charging",
    "capacity", "power",
    "length",
    "inputPort", "outputPort",
    "material", "compatibility", "connection",
    "weight", "dimensions",
]

def make_base_specs():
    """Tạo dict specs với đầy đủ key, giá trị mặc định là chuỗi rỗng."""
    return {k: "" for k in SPEC_KEYS}

def normalize_spec_value(v):
    """
    Chuẩn hoá value specs thành string (phù hợp đẩy vào DB):
    - Nếu là dict: join "Key: Value" bằng '; '
    - Nếu là None: trả ""
    - Nếu là string: giữ nguyên
    - Ngược lại: str(v)
    """
    if v is None:
        return ""
    if isinstance(v, dict):
        parts = [f"{sk}: {sv}" for sk, sv in v.items()]
        return "; ".join(parts)
    if isinstance(v, str):
        return v
    return str(v)


# ================== CẤU HÌNH CÁC CATEGORY PHỤ KIỆN (URL CỐ ĐỊNH) ==================

ACCESSORY_CATEGORIES = [
    {
        "label": "Phụ kiện Apple",
        "url": f"{BASE_URL}/phu-kien/apple.html",
        "product_type": "Phụ kiện điện thoại"
    },
    {
        "label": "Cáp, sạc",
        "url": f"{BASE_URL}/phu-kien/sac-dien-thoai.html",
        "product_type": "Phụ kiện điện thoại"
    },
    {
        "label": "Pin sạc dự phòng",
        "url": f"{BASE_URL}/phu-kien/pin-du-phong.html",
        "product_type": "Phụ kiện điện thoại"
    },
    {
        "label": "Bao da, ốp lưng",
        "url": f"{BASE_URL}/phu-kien/bao-da-op-lung.html",
        "product_type": "Phụ kiện điện thoại"
    },
    {
        "label": "Dán màn hình",
        "url": f"{BASE_URL}/phu-kien/dan-man-hinh.html",
        "product_type": "Phụ kiện điện thoại"
    },
    {
        "label": "Thẻ nhớ, USB",
        "url": f"{BASE_URL}/phu-kien/the-nho-usb-otg.html",
        "product_type": "Thiết bị lưu trữ"
    },
    {
        "label": "Thiết bị mạng",
        "url": f"{BASE_URL}/phu-kien/thiet-bi-mang.html",
        "product_type": "Thiết bị mạng"
    },
    # mấy cái dưới là đoán slug, nếu 404 thì sửa tay lại cho đúng:
    {
        "label": "Thiết bị lưu trữ (HDD/SSD/USB)",
        "url": f"{BASE_URL}/phu-kien/thiet-bi-luu-tru.html",
        "product_type": "Thiết bị lưu trữ"
    },
    {
        "label": "Phụ kiện Laptop",
        "url": f"{BASE_URL}/phu-kien/may-tinh-laptop.html",
        "product_type": "Phụ kiện laptop"
    },
    {
        "label": "Gaming Gear",
        "url": f"{BASE_URL}/phu-kien/gaming-gear.html",
        "product_type": "Gaming Gear"
    },
    {
        "label": "Phụ kiện khác",
        "url": f"{BASE_URL}/phu-kien/phu-kien-khac.html",
        "product_type": "Phụ kiện khác"
    },
    {
        "label": "Sim 3G/4G/5G",
        "url": f"{BASE_URL}/sim-3g-4g-nghe-goi.html",
        "product_type": "Sim"
    },
]

# ================== HÀM HỖ TRỢ CHUNG ==================

def clean_money(text: str) -> int:
    """Chuyển '24.990.000đ' -> 24990000 (int). Nếu fail thì trả 0."""
    digits = re.sub(r"[^\d]", "", text)
    return int(digits) if digits else 0


def extract_description(full_text: str) -> str:
    """
    Lấy đoạn mô tả chính từ phần 'Đặc điểm nổi bật ...'
    Nếu không có thì lấy khoảng 800 ký tự đầu.
    """
    marker = "Đặc điểm nổi bật"
    if marker not in full_text:
        return full_text[:800].strip()

    desc_part = full_text.split(marker, 1)[1]

    stop_words = [
        "Thông số kỹ thuật",
        "Câu hỏi thường gặp",
        "Sản phẩm tương tự",
        "Giá sản phẩm",
        "Hỏi và đáp",
    ]
    for sw in stop_words:
        if sw in desc_part:
            desc_part = desc_part.split(sw, 1)[0]
            break

    return desc_part.strip()


def extract_brand_from_text(full_text: str, fallback_name: str) -> str:
    """
    Lấy brand từ block 'Hãng sản xuất' hoặc 'Thương hiệu'.
    Nếu không có thì trả về 'Không rõ'.
    """
    brand = None
    for key in ["Hãng sản xuất", "Thương hiệu"]:
        if key in full_text:
            seg = full_text.split(key, 1)[1]
            lines = [l.strip() for l in seg.split("\n") if l.strip()]
            if lines:
                brand = lines[0]
                break

    if brand:
        return brand

    # fallback rất nhẹ (lọc 1 số brand phổ biến)
    name_lower = fallback_name.lower()
    for k in ["apple", "anker", "ugreen", "baseus", "samsung", "asus", "logitech",
              "msi", "sony", "hyper", "mophie", "belkin", "tp-link", "yoosee"]:
        if k in name_lower:
            return k.capitalize()
    return "Không rõ"


def extract_colors(full_text: str):
    """
    Lấy danh sách màu từ block 'Màu sắc ... Đen 175.000₫, Trắng 175.000₫ ...'
    """
    colors = []
    if "Màu sắc" not in full_text:
        return colors

    seg = full_text.split("Màu sắc", 1)[1]

    stop_words = [
        "ĐẶT", "Đặt", "Ưu đãi", "Ưu đãi thanh toán",
        "Thông số kỹ thuật", "Đặc điểm nổi bật"
    ]
    for sw in stop_words:
        idx = seg.find(sw)
        if idx != -1:
            seg = seg[:idx]
            break

    # Bắt các chuỗi dạng: "Đen 175.000₫", "Trắng 175.000₫"
    matches = re.findall(r"([A-Za-zÀ-ỹ0-9\s\/\+\-]+?)\s+[\d\.]+\s*₫", seg)
    for m in matches:
        color = m.strip(" -*\n\t").strip()
        if color and color not in colors:
            colors.append(color)

    return colors


def extract_images(soup: BeautifulSoup, product_name: str):
    """
    Lấy nhiều ảnh sản phẩm:
    - Ảnh og:image
    - Các <img> có alt chứa vài từ đầu của tên sản phẩm
    Trả về list unique.
    """
    images = set()

    # og:image
    og = soup.find("meta", property="og:image")
    if og and og.get("content"):
        images.add(og["content"].strip())

    # lấy vài từ đầu làm keyword
    words = product_name.split()
    name_kw = " ".join(words[:3]).lower() if len(words) >= 3 else product_name.lower()
    name_kw = name_kw[:12]  # tránh quá dài

    for img in soup.find_all("img"):
        src = img.get("src") or img.get("data-src") or ""
        if not src:
            continue

        alt = (img.get("alt") or "").lower()
        # lọc ảnh có alt chứa tên sản phẩm (tương đối)
        if name_kw and name_kw in alt:
            if not src.startswith("http"):
                if src.startswith("/"):
                    src = BASE_URL + src
                else:
                    src = BASE_URL + "/" + src
            images.add(src)

    return list(images)


# ================== THÔNG SỐ KỸ THUẬT (SPEC) CHO PHỤ KIỆN ==================

def extract_specs_block(full_text: str) -> dict:
    """
    Cắt block 'Thông số kỹ thuật' rồi parse thành dict.

    Logic:
    - Dò từ "Thông số kỹ thuật" tới trước các phần khác (Giá sản phẩm, Hỏi đáp,...)
    - Tách thành từng dòng.
    - Dò xem dòng nào là key (Trọng lượng, Kích thước, Thời gian sử dụng, ...)
      Các dòng tiếp theo là value cho key đó cho tới khi gặp key mới.
    - Nếu value gồm toàn dòng dạng 'SubKey: SubValue' thì convert thành object:
        'Kích thước': {'Tai nghe': '...', 'Hộp sạc': '...'}
      ngược lại ghép thành 1 string.
    """

    marker = "Thông số kỹ thuật"
    if marker not in full_text:
        return {}

    block = full_text.split(marker, 1)[1]

    stop_words = [
        "Giá sản phẩm",
        "Đặc điểm nổi bật",
        "Câu hỏi thường gặp",
        "Hỏi và đáp",
        "Hỏi đáp",
        "Sản phẩm tương tự",
    ]
    for sw in stop_words:
        idx = block.find(sw)
        if idx != -1:
            block = block[:idx]
            break

    lines = [l.strip() for l in block.split("\n") if l.strip()]
    # Bỏ mấy dòng kiểu "Xem thêm thông số kỹ thuật"
    lines = [l for l in lines if not l.lower().startswith("xem ")]

    def is_probably_key(line: str) -> bool:
        """Heuristic: dòng có vẻ là tên thông số (Trọng lượng, Kích thước, ...)"""
        s = line.strip().rstrip(":")
        if not s:
            return False

        # quá dài -> thường là value, không phải key
        if len(s) > 50:
            return False

        # nếu có đơn vị / số liệu thì khả năng cao là value (mm, g, mAh, W, inch, Hz, GB,...)
        units = ["mm", "cm", "mAh", "mah", "w", "hz", "inch", '"',
                 "gb", "tb", "kg", "g", "mbps", "ghz"]
        if any(u in s.lower() for u in units) and re.search(r"\d", s):
            return False

        return True

    def value_lines_to_value(value_lines):
        """
        Nếu tất cả dòng đều có format 'SubKey: SubValue' thì trả dict,
        ngược lại trả string ghép bằng '; '.
        """
        sub_items = {}
        all_sub = True

        for ln in value_lines:
            m = re.match(r"([^:]+):\s*(.+)$", ln)
            if not m:
                all_sub = False
                break
            sub_key = m.group(1).strip()
            sub_val = m.group(2).strip()
            if sub_key:
                sub_items[sub_key] = sub_val

        if all_sub and sub_items:
            return sub_items

        return "; ".join(value_lines).strip()

    specs = {}
    current_key = None
    value_lines = []

    def flush_current():
        nonlocal current_key, value_lines, specs
        if current_key and value_lines:
            specs[current_key] = value_lines_to_value(value_lines)
        current_key = None
        value_lines = []

    for line in lines:
        if current_key is None:
            # chưa có key -> cố gắng coi line này là key
            if is_probably_key(line):
                current_key = line.rstrip(":").strip()
                value_lines = []
            else:
                # nếu ngay dòng đầu đã là value thì bỏ qua
                continue
        else:
            # đang ở trong 1 key
            if is_probably_key(line) and value_lines:
                # gặp key mới -> flush key cũ
                flush_current()
                current_key = line.rstrip(":").strip()
                value_lines = []
            else:
                # line này là value tiếp theo của current_key
                value_lines.append(line)

    # flush key cuối
    flush_current()

    return specs


def build_accessory_specs(specs_dict: dict) -> dict:
    """
    Chuẩn hoá spec phụ kiện theo schema chung:
    - luôn đủ các key trong SPEC_KEYS, cái nào không có để ""
    - dùng normalize_spec_value để đảm bảo value là string (dễ lưu DB)
    """
    specs = make_base_specs()

    # pin / dung lượng
    specs["battery"] = normalize_spec_value(
        specs_dict.get("Dung lượng pin") or specs_dict.get("Pin") or ""
    )
    specs["capacity"] = normalize_spec_value(specs_dict.get("Dung lượng", ""))

    # công suất sạc
    specs["power"] = normalize_spec_value(
        specs_dict.get("Công suất tối đa") or specs_dict.get("Công suất") or ""
    )

    # chiều dài dây
    specs["length"] = normalize_spec_value(
        specs_dict.get("Chiều dài cáp")
        or specs_dict.get("Chiều dài dây")
        or specs_dict.get("Độ dài dây")
        or ""
    )

    # cổng kết nối
    specs["inputPort"] = normalize_spec_value(specs_dict.get("Cổng vào", ""))
    specs["outputPort"] = normalize_spec_value(
        specs_dict.get("Cổng ra")
        or specs_dict.get("Cổng/chuẩn kết nối")
        or specs_dict.get("Cổng kết nối")
        or ""
    )

    # Chất liệu / tương thích / kết nối
    specs["material"] = normalize_spec_value(specs_dict.get("Chất liệu", ""))
    specs["compatibility"] = normalize_spec_value(
        specs_dict.get("Tương thích")
        or specs_dict.get("Thiết bị tương thích")
        or ""
    )
    specs["connection"] = normalize_spec_value(
        specs_dict.get("Kết nối")
        or specs_dict.get("Loại kết nối")
        or ""
    )

    # Một số phụ kiện thông minh vẫn có CPU / RAM / bộ nhớ / OS (VD: TV Box, camera...)
    specs["cpu"] = normalize_spec_value(
        specs_dict.get("Loại CPU")
        or specs_dict.get("Chip xử lý (CPU)")
        or specs_dict.get("Chip xử lý")
        or ""
    )
    specs["ram"] = normalize_spec_value(
        specs_dict.get("Dung lượng RAM") or specs_dict.get("RAM") or ""
    )
    specs["storage"] = normalize_spec_value(
        specs_dict.get("Bộ nhớ trong")
        or specs_dict.get("Dung lượng bộ nhớ trong")
        or ""
    )
    specs["os"] = normalize_spec_value(specs_dict.get("Hệ điều hành", ""))

    # Trọng lượng / kích thước nếu có (có thể là string hoặc object con -> normalize thành string)
    specs["weight"] = normalize_spec_value(specs_dict.get("Trọng lượng", ""))
    specs["dimensions"] = normalize_spec_value(specs_dict.get("Kích thước", ""))

    # Lưu full raw để sau này muốn parse thêm vẫn còn
    specs["raw"] = specs_dict
    return specs


# ================== LẤY THÔNG TIN TRANG CHI TIẾT PHỤ KIỆN ==================

def get_accessory_detail(url: str, product_type: str, category_label: str):
    """Vào trang chi tiết phụ kiện, lấy full info. Nếu không giống trang sản phẩm -> trả None."""
    res = requests.get(url, headers=HEADERS, timeout=15)
    if res.status_code != 200:
        print(f"      ⚠️ HTTP {res.status_code}, bỏ qua")
        return None

    soup = BeautifulSoup(res.text, "html.parser")

    h1 = soup.find("h1")
    if not h1:
        return None

    name = " ".join(h1.get_text(strip=True).split())

    full_text = soup.get_text("\n", strip=True)

    # Nếu không có cả Giá sản phẩm và Đặc điểm nổi bật thì khả năng cao không phải trang sản phẩm
    if ("Giá sản phẩm" not in full_text) and ("Đặc điểm nổi bật" not in full_text):
        print("      -> Không thấy 'Giá sản phẩm' / 'Đặc điểm nổi bật' => bỏ qua.")
        return None

    # Thông số kỹ thuật (đồng bộ cách làm với phone / laptop)
    specs_dict = extract_specs_block(full_text)
    if specs_dict:
        accessory_specs = build_accessory_specs(specs_dict)
    else:
        accessory_specs = make_base_specs()
        accessory_specs["raw"] = {}

    # Giá & giá cũ
    price = 0
    old_price = 0
    if "Giá sản phẩm" in full_text:
        tail = full_text.split("Giá sản phẩm", 1)[1][:500]
        money = re.findall(r"([\d\.]+)\s*đ", tail)
        if money:
            price = clean_money(money[0])
        if len(money) > 1:
            old_price = clean_money(money[1])

    if price == 0:
        money = re.findall(r"([\d\.]+)\s*đ", full_text)
        if money:
            price = clean_money(money[0])
        if len(money) > 1 and old_price == 0:
            old_price = clean_money(money[1])

    if old_price == 0:
        old_price = price

    # Rating: "4.9 (66 đánh giá)"
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*\(\s*(\d+)\s*đánh giá", full_text)
    if m:
        rate = float(m.group(1).replace(",", "."))
        count = int(m.group(2))
    else:
        rate = 0.0
        count = 0

    description = extract_description(full_text)
    brand = extract_brand_from_text(full_text, name)
    colors = extract_colors(full_text)
    images = extract_images(soup, name)

    # ✅ Đồng bộ với ProductDataType
    main_image = images[0] if images else ""

    product = {
        "id": random.randint(1_000_000_000, 9_999_999_999),
        "productType": product_type,          # VD: "Phụ kiện điện thoại" / "Phụ kiện laptop" / "Thiết bị mạng"
        "category": category_label,           # VD: "Cáp, sạc", "Phụ kiện Apple"...
        "productName": name,
        "imageUrl": main_image,               # string
        "imageUrls": images,                  # string[]
        "price": price,
        "state": "new",
        "order": random.randint(10, 300),
        "type": category_label,
        "brand": brand,
        "size": [],                           # phụ kiện thường không cần size
        "color": colors,
        "versions": [],                       # phụ kiện không có version -> []
        "quantity": random.randint(10, 200),
        "rating": {
            "rate": rate,
            "count": count
        },
        "oldPrice": old_price,
        "description": description,
        "specs": accessory_specs,             # 👈 specs chuẩn schema chung
        "link": url
    }

    return product


# ================== CRAWL 1 CATEGORY PHỤ KIỆN ==================

BAD_SUBSTRINGS = [
    "/tin-tuc", "/khuyen-mai", "mua-hang", "chinh-sach",
    "bao-hanh", "ho-tro", "uu-dai", "tra-gop-online",
    "tra-gop-bang-the", "vat-refund"
]

def crawl_accessory_category(cfg: dict, max_products: int = 40):
    url = cfg["url"]
    product_type = cfg["product_type"]
    label = cfg["label"]

    print(f"\n=== Category: {label} ===")
    print("URL:", url)

    try:
        res = requests.get(url, headers=HEADERS, timeout=20)
    except Exception as e:
        print("  ❌ Lỗi request:", e)
        return []

    if res.status_code != 200:
        print(f"  ⚠️ HTTP {res.status_code} -> bỏ qua category này")
        return []

    soup = BeautifulSoup(res.text, "html.parser")

    products = []
    seen_links = set()

    # Heuristic: lấy các <a> có text chứa giá / 'Trả góp' / 'Giảm' và href .html
    for a in soup.select("a[href$='.html']"):
        href = a.get("href")
        if not href:
            continue

        text = a.get_text(" ", strip=True)
        if not text:
            continue

        if href.startswith("http"):
            detail_url = href
        else:
            detail_url = BASE_URL.rstrip("/") + "/" + href.lstrip("/")

        path_lower = detail_url.lower()

        # bỏ các link chắc chắn không phải sản phẩm
        if any(bad in path_lower for bad in BAD_SUBSTRINGS):
            continue

        # phải có dấu đ + số, hoặc chữ "Trả góp" / "Giảm", để lọc bài tin, menu...
        if not (("đ" in text and re.search(r"\d", text)) or ("Trả góp" in text) or ("Giảm" in text)):
            continue

        if detail_url in seen_links:
            continue
        seen_links.add(detail_url)

        print(f"  ➡ Lấy sản phẩm: {detail_url}")

        try:
            product = get_accessory_detail(detail_url, product_type, label)
        except Exception as e:
            print("      ❌ Lỗi, bỏ qua:", e)
            continue

        if not product:
            continue

        products.append(product)

        if len(products) >= max_products:
            break

        time.sleep(0.1)  # nghỉ để đỡ bị chặn

    print(f"  -> Lấy được {len(products)} sản phẩm từ '{label}'")
    return products


# ================== CRAWL TẤT CẢ PHỤ KIỆN ==================

def crawl_all_accessories(max_products_per_cat: int = 40):
    all_products = []
    for cfg in ACCESSORY_CATEGORIES:
        prods = crawl_accessory_category(cfg, max_products=max_products_per_cat)
        all_products.extend(prods)
    return all_products


if __name__ == "__main__":
    data = crawl_all_accessories(max_products_per_cat=50)

    with open("cellphones_accessories2.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)

    print("\nDONE! Saved to cellphones_accessories2.json")
    print("Total products:", len(data))
