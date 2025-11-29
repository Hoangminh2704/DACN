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

# ====== SCHEMA CHUNG CHO SPECS (DÙNG CHUNG PHONE / LAPTOP / ACCESSORIES) ======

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


# ====== HỖ TRỢ CHUNG ======

def clean_money(text: str) -> int:
    """Chuyển '24.990.000đ' -> 24990000 (int). Nếu fail thì trả 0."""
    digits = re.sub(r"[^\d]", "", text)
    return int(digits) if digits else 0


BRAND_ALIASES = {
    # Phone brands
    "iphone": "Apple",
    "apple": "Apple",
    "samsung": "Samsung",
    "xiaomi": "Xiaomi",
    "redmi": "Xiaomi",
    "oppo": "OPPO",
    "vivo": "Vivo",
    "realme": "realme",
    "tecno": "Tecno",
    "nokia": "Nokia",
    "honor": "HONOR",
    "google pixel": "Google",
    "google": "Google",
    "asus": "ASUS",
    "sony": "Sony",
    "masstel": "Masstel",
    "nubia": "Nubia",
    "huawei": "Huawei",

    # Laptop brands
    "dell": "Dell",
    "lenovo": "Lenovo",
    "hp": "HP",
    "msi": "MSI",
    "acer": "Acer",
    "gigabyte": "Gigabyte",
    "lg": "LG",
    "surface": "Microsoft",
    "macbook": "Apple",
    "victus": "HP",    # HP Victus
}

def detect_brand(product_name: str) -> str:
    name_lower = product_name.lower()
    for key, brand in BRAND_ALIASES.items():
        if key in name_lower:
            return brand
    return "Khác"


def extract_description(full_text: str) -> str:
    """
    Lấy đoạn mô tả chính từ phần 'Đặc điểm nổi bật ...'
    Nếu không có thì lấy khoảng 800 ký tự đầu để đỡ bị trống.
    """
    marker = "Đặc điểm nổi bật"
    if marker not in full_text:
        return full_text[:800].strip()

    desc_part = full_text.split(marker, 1)[1]

    stop_words = [
        "Thông số kỹ thuật",
        "Câu hỏi thường gặp",
        "Sản phẩm tương tự",
        "Mua điện thoại",
        "Mua laptop",
        "Giá sản phẩm",
    ]
    for sw in stop_words:
        if sw in desc_part:
            desc_part = desc_part.split(sw, 1)[0]
            break

    return desc_part.strip()


def clean_capacity(s: str) -> str:
    """Chuẩn hóa '8 GB' -> '8GB', '256 gb' -> '256GB'."""
    m = re.search(r"(\d+)\s*(GB|Tb|TB|gb|Gb)", s)
    if not m:
        return s.strip()
    return m.group(1) + m.group(2).upper().replace("B", "B")


def extract_versions_from_specs(full_text: str):
    """
    Lấy phiên bản RAM + ROM cho laptop:
    - 'Dung lượng RAM'
    - 'Bộ nhớ trong' hoặc 'Ổ cứng'
    Ví dụ: 8 GB + 512 GB -> ['8GB 512GB']
    """
    ram = None
    storage = None

    if "Dung lượng RAM" in full_text:
        seg = full_text.split("Dung lượng RAM", 1)[1]
        lines = [l.strip() for l in seg.split("\n") if l.strip()]
        if lines:
            ram = lines[0]

    # ưu tiên 'Bộ nhớ trong', nếu không thì 'Ổ cứng'
    if "Bộ nhớ trong" in full_text:
        seg = full_text.split("Bộ nhớ trong", 1)[1]
        lines = [l.strip() for l in seg.split("\n") if l.strip()]
        if lines:
            storage = lines[0]
    elif "Ổ cứng" in full_text:
        seg = full_text.split("Ổ cứng", 1)[1]
        lines = [l.strip() for l in seg.split("\n") if l.strip()]
        if lines:
            storage = lines[0]

    parts = []
    if ram:
        parts.append(clean_capacity(ram))
    if storage:
        parts.append(clean_capacity(storage))

    if not parts:
        return []

    return [" ".join(parts)]  # ví dụ: ["16GB 512GB"]


def extract_colors(full_text: str):
    """
    Lấy danh sách màu từ block 'Màu sắc ...'
    Nếu không match được gì thì trả []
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

    matches = re.findall(r"([A-Za-zÀ-ỹ0-9\s\/\+\-]+?)\s+[\d\.]+\s*₫", seg)
    for m in matches:
        color = m.strip(" -*\n\t").strip()
        if color and color not in colors:
            colors.append(color)

    return colors


def extract_images(soup: BeautifulSoup, url: str):
    """
    Lấy tất cả ảnh của sản phẩm:
    - lọc theo slug của sản phẩm (tên trong URL)
    - đọc cả src và data-src
    - chuẩn hoá thành full URL
    """
    slug = url.rsplit("/", 1)[-1].split(".html")[0]
    imgs = soup.find_all("img")
    results = []
    seen = set()

    for img in imgs:
        src = img.get("data-src") or img.get("src")
        if not src:
            continue

        # chỉ lấy ảnh có liên quan tới sản phẩm (tên file chứa slug)
        if slug not in src:
            continue

        # chuẩn hoá URL
        if src.startswith("//"):
            src = "https:" + src
        elif src.startswith("/"):
            src = BASE_URL.rstrip("/") + src

        if src not in seen:
            seen.add(src)
            results.append(src)

    return results


# ====== THÔNG SỐ KỸ THUẬT (SPEC) CHO LAPTOP ======

def extract_specs_block(full_text: str) -> dict:
    """
    Cắt block 'Thông số kỹ thuật' rồi parse thành dict.

    Logic:
    - Dò từ "Thông số kỹ thuật" tới trước các phần khác (Giá sản phẩm, Hỏi đáp,...)
    - Tách thành từng dòng.
    - Dò xem dòng nào là key (Trọng lượng, Kích thước, CPU, RAM, ...)
      Các dòng tiếp theo là value cho key đó cho tới khi gặp key mới.
    - Nếu value gồm toàn dòng dạng 'SubKey: SubValue' thì convert thành object:
        'Kích thước': {'Dài': '...', 'Rộng': '...'}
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

        # nếu có đơn vị / số liệu thì khả năng cao là value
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


def build_laptop_specs(specs_dict: dict) -> dict:
    """
    Chuẩn hoá spec laptop theo schema chung.
    Luôn đủ tất cả key trong SPEC_KEYS, cái nào không có thì để "".
    """
    specs = make_base_specs()

    specs["cpu"] = (
        specs_dict.get("Loại CPU")
        or specs_dict.get("Công nghệ CPU")
        or specs_dict.get("Bộ vi xử lý")
        or ""
    )
    specs["ram"] = specs_dict.get("Dung lượng RAM") or specs_dict.get("RAM") or ""
    specs["storage"] = (
        specs_dict.get("Bộ nhớ trong")
        or specs_dict.get("Ổ cứng")
        or specs_dict.get("Ổ lưu trữ")
        or ""
    )
    specs["gpu"] = (
        specs_dict.get("Loại card đồ họa")
        or specs_dict.get("Card đồ họa")
        or specs_dict.get("Card màn hình")
        or ""
    )
    specs["screenSize"] = (
        specs_dict.get("Màn hình rộng")
        or specs_dict.get("Kích thước màn hình")
        or ""
    )
    specs["screenTech"] = specs_dict.get("Công nghệ màn hình", "")
    specs["resolution"] = (
        specs_dict.get("Độ phân giải màn hình")
        or specs_dict.get("Độ phân giải")
        or ""
    )
    specs["battery"] = (
        specs_dict.get("Dung lượng pin")
        or specs_dict.get("Pin")
        or ""
    )
    specs["os"] = specs_dict.get("Hệ điều hành") or specs_dict.get("HĐH") or ""

    specs["weight"] = specs_dict.get("Trọng lượng", "")
    specs["dimensions"] = specs_dict.get("Kích thước", "")

    # các field khác (sim, network, rearCamera, ...) laptop thường không có -> giữ ""

    specs["raw"] = specs_dict
    return specs


# ====== LẤY THÔNG TIN TRANG CHI TIẾT (LAPTOP) ======

def get_product_detail(url: str):
    """
    Vào trang chi tiết sản phẩm laptop, lấy full info.
    Nếu không phải model cụ thể (landing page) -> trả None.
    """
    res = requests.get(url, headers=HEADERS, timeout=15)
    res.raise_for_status()
    soup = BeautifulSoup(res.text, "html.parser")

    # Tên sản phẩm
    h1 = soup.find("h1")
    if not h1:
        return None

    name = " ".join(h1.get_text(strip=True).split())
    name_lower = name.lower()

    # Thương hiệu
    brand = detect_brand(name)

    # Bỏ qua các trang kiểu "Laptop chơi game giá rẻ", "Laptop văn phòng giá rẻ" mà không có brand
    if (name_lower.startswith("laptop") or name_lower.startswith("máy tính")) and brand == "Khác":
        print(f"   -> Bỏ qua trang không phải model cụ thể: {name}")
        return None

    # Ảnh sản phẩm (og:image) - ảnh đại diện
    og = soup.find("meta", property="og:image")
    og_image = og["content"].strip() if og and og.get("content") else ""

    # Tất cả ảnh liên quan tới sản phẩm
    image_list = extract_images(soup, url)
    if not image_list and og_image:
        image_list = [og_image]

    main_image = image_list[0] if image_list else ""

    # Text full dùng để tìm giá, mô tả, rating, version, màu, specs
    full_text = soup.get_text("\n", strip=True)

    # Thông số kỹ thuật
    specs_dict = extract_specs_block(full_text)
    if specs_dict:
        laptop_specs = build_laptop_specs(specs_dict)
    else:
        laptop_specs = make_base_specs()
        laptop_specs["raw"] = {}

    # Giá sản phẩm & giá cũ
    price = 0
    old_price = 0
    if "Giá sản phẩm" in full_text:
        tail = full_text.split("Giá sản phẩm", 1)[1][:500]
        money = re.findall(r"([\d\.]+)\s*đ", tail)
        if money:
            price = clean_money(money[0])
        if len(money) > 1:
            old_price = clean_money(money[1])

    # fallback nếu không bắt được trong block "Giá sản phẩm"
    if price == 0:
        money = re.findall(r"([\d\.]+)\s*đ", full_text)
        if money:
            price = clean_money(money[0])
        if len(money) > 1 and old_price == 0:
            old_price = clean_money(money[1])

    if old_price == 0:
        old_price = price

    # Rating: dạng "4.8 (6 đánh giá)"
    m = re.search(r"(\d+(?:\.\d+)?)\s*\(\s*(\d+)\s*đánh giá", full_text)
    if m:
        rate = float(m.group(1))
        count = int(m.group(2))
    else:
        rate = 0.0
        count = 0

    # Mô tả
    description = extract_description(full_text)

    # Phiên bản (RAM + SSD)
    versions = extract_versions_from_specs(full_text)

    # Màu sắc (nếu tìm được)
    colors = extract_colors(full_text)

    # ✅ Đồng bộ với ProductDataType + có specs
    product = {
        "id": random.randint(1_000_000_000, 9_999_999_999),
        "productType": "Laptop",
        "category": "Laptop",          # thêm field category theo schema TS
        "productName": name,
        "imageUrl": main_image,        # string
        "imageUrls": image_list,       # string[]
        "price": price,
        "state": "new",
        "order": random.randint(10, 300),
        "type": "Laptop",
        "brand": brand,
        "size": [],                    # laptop không dùng size
        "color": colors,
        "versions": versions,          # string[]
        "quantity": random.randint(5, 50),
        "rating": {
            "rate": rate,
            "count": count
        },
        "oldPrice": old_price,
        "description": description,
        "specs": laptop_specs,         # 👈 specs đồng bộ với phone/accessories
        "link": url
    }

    return product


# ====== CRAWL TRANG DANH MỤC LAPTOP ======

def is_laptop_slug(slug: str) -> bool:
    """
    Lọc slug để chỉ giữ lại link laptop / macbook:
    - Chứa 'laptop'
    - Hoặc 'macbook'
    - Hoặc 'surface'
    """
    s = slug.lower()
    return any(k in s for k in ["laptop", "macbook", "surface"])


def crawl_cellphones_laptop(category_url: str, max_products: int = 50):
    """
    Lấy list laptop từ trang category (laptop.html),
    sau đó vào từng trang chi tiết.
    """
    res = requests.get(category_url, headers=HEADERS, timeout=15)
    res.raise_for_status()
    soup = BeautifulSoup(res.text, "html.parser")

    products = []
    seen_links = set()

    # Bắt tất cả link .html rồi lọc thêm bằng slug (laptop / macbook / surface)
    for a in soup.select("a[href$='.html']"):
        href = a.get("href")
        if not href:
            continue

        if href.startswith("http"):
            url = href
        else:
            url = BASE_URL.rstrip("/") + "/" + href.lstrip("/")

        # chỉ lấy trong domain cellphones.com.vn
        if not url.startswith(BASE_URL):
            continue

        # Loại bỏ trang danh mục / so sánh
        slug = url.rsplit("/", 1)[-1]
        if not is_laptop_slug(slug):
            continue
        if "so-sanh" in url:
            continue

        if url in seen_links:
            continue
        seen_links.add(url)

        print("➡ Lấy laptop:", url)

        try:
            product = get_product_detail(url)
        except Exception as e:
            print("   ❌ Lỗi, bỏ qua:", e)
            continue

        if not product:
            continue

        products.append(product)

        if len(products) >= max_products:
            break

        time.sleep(0.3)

    return products


if __name__ == "__main__":
    CATEGORY_URL = "https://cellphones.com.vn/laptop.html"

    data = crawl_cellphones_laptop(CATEGORY_URL, max_products=100)

    with open("cellphones_laptops2.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)

    print("DONE! Saved to cellphones_laptops2.json. Total products:", len(data))
