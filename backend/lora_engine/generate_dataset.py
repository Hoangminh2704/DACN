#!/usr/bin/env python3
"""
generate_dataset.py
===================
Generates a 3 000-line JSONL fine-tuning dataset for a LoRA-fine-tuned LLaMA-3 8B
e-commerce recommendation engine.

Dataset split
-------------
  • 1 500 lines  – Conversational / consulting (Part 1)
  • 1 500 lines  – Strict keyword extraction (Part 2)

Each part is evenly distributed across 10 e-commerce domains:
  Tech | Fashion | Healthcare | Sports | Mom & Baby |
  Home Appliances | Beauty | Books | Pets | Automotive

The script calls the OpenAI API (gpt-4o-mini) in batches of 50 rows per call
and writes results directly to `final_dataset.jsonl`.  After all domains are
generated it shuffles the file so the model learns both tasks equally.

Usage
-----
  # 1. Install dependencies
  pip install -r requirements.txt

  # 2. Configure
  cp .env.example .env          # then fill OPENAI_API_KEY

  # 3. Generate
  python generate_dataset.py
"""

from __future__ import annotations

import json
import math
import os
import random
import sys
import time
from pathlib import Path

# ── third-party ────────────────────────────────────────────────────────────────
from dotenv import load_dotenv
from openai import OpenAI

# ── env ───────────────────────────────────────────────────────────────────────
load_dotenv()

CLIENT = OpenAI(api_key=os.getenv("OPENAI_API_KEY", ""))
MODEL  = "gpt-4o-mini"
OUTPUT_FILE = Path(__file__).parent / "final_dataset.jsonl"
BATCH_SIZE  = 50   # rows per API call (keeps latency manageable)
TOTAL       = 3000
PART_SIZES  = {"chat": 1500, "extraction": 1500}
DOMAINS     = [
    "Tech",
    "Fashion",
    "Healthcare",
    "Sports",
    "Mom & Baby",
    "Home Appliances",
    "Beauty",
    "Books",
    "Pets",
    "Automotive",
]

# ── fixed lifestyle interests (no hallucinated product names) ──────────────────
INTERESTS_LIST = [
    "Nhiếp ảnh",
    "Du lịch & Phượt",
    "Chơi game",
    "Thể thao & Tập gym",
    "Nấu ăn",
    "Đọc sách",
    "Chăm sóc thú cưng",
    "Sáng tạo nội dung",
    "Chăm sóc sắc đẹp",
    "Nghe nhạc & Xem phim",
]

# ── domain templates ──────────────────────────────────────────────────────────
# Each domain carries:
#   seed_products  – plausible "recent purchase" items for Part 1 input
#   product_pool   – broad list of products available in the domain

DOMAIN_DATA: dict[str, dict] = {
    "Tech": {
        "seed_products": [
            "MacBook Pro M3",
            "iPhone 15 Pro",
            "iPad Air M2",
            "Samsung Galaxy S24 Ultra",
            "Sony WH-1000XM5",
            "Apple Watch Series 9",
            "Dell XPS 15",
            "Nintendo Switch OLED",
            "DJI Mini 4 Pro",
            "Logitech MX Master 3S",
        ],
        "product_pool": [
            "Ốp lưng iPhone", "Tai nghe AirPods Pro", "Sạc dự phòng 20000mAh",
            "Cáp USB-C Lightning", "Balo chống sốc 15 inch", "Giá đỡ laptop",
            "Chuột không dây", "Bàn phím cơ", "Miếng lót tản nhiệt",
            "Hub USB-C", "Màn hình phụ portable", "Webcam 4K",
            "Gậy selfie", "Đế sạc không dây", "Khay tản nhiệt laptop",
            "Phụ kiện Apple Watch", "Bộ sạc nhanh GaN", "Túi đựng máy ảnh",
            "Thẻ nhớ microSD", "HDMI không dây",
        ],
        "occupations": [
            "Lập trình viên", "Designer đồ họa", "Kỹ sư xây dựng",
            "Giáo viên", "Nhân viên văn phòng", "Freelancer",
        ],
    },
    "Fashion": {
        "seed_products": [
            "Áo sơ mi trắng nam", "Váy hoa nữ", "Quần jeans slim fit",
            "Giày thể thao Nike Air Max", "Túi xách da", "Áo phông basic",
            "Áo khoác gió", "Dép sandals nam", "Vòng tay bạc",
            "Kính râm Polaroid",
        ],
        "product_pool": [
            "Thắt lưng da", "Vớ nam cao cổ", "Găng tay len",
            "Mũ len beanies", "Khăn choàng cổ", "Bóp tiền da",
            "Dây chuyền vàng", "Bông tẩy trang", "Son môi",
            "Kem dưỡng tay", "Nước hoa nam", "Sữa tắm thơm",
            "Lăn khử mùi", "Bàn chải đánh răng điện", "Dao cạo râu",
        ],
        "occupations": [
            "Nhân viên bán lẻ", "MC / Biên tập viên", "Shipper",
            "Công nhân", "Bác sĩ", "Luật sư",
        ],
    },
    "Healthcare": {
        "seed_products": [
            "Máy đo huyết áp Omron", "Máy xông mũi họng", "Nhiệt kế điện tử",
            "Máy đo đường huyết", "Máy massage cầm tay",
            "Ghế massage", "Máy tập Yoga", "Dụng cụ tập gym tại nhà",
            "Bình nước 2L", "Hộp thuốc chia liều",
        ],
        "product_pool": [
            "Miếng dán nhiệt", "Bông y tế", "Cồn sát khuẩn",
            "Khẩu trang N95", "Găng tay y tế", "Thuốc bổ sung Vitamin D",
            "Omega-3", "Bột protein whey", "Trà thảo mộc",
            "Máy hút ẩm", "Nệm memory foam", "Gối ortho",
            "Băng keo y tế", "Kính lúp đọc sách", "Máy đo SpO2",
        ],
        "occupations": [
            "Bác sĩ", "Y tá", "Dược sĩ", "Giáo viên",
            "Kế toán", "Nhân viên bảo vệ",
        ],
    },
    "Sports": {
        "seed_products": [
            "Giày chạy bộ Running Pro X", "Áo thun thể thao dri-fit",
            "Bóng đá Adidas", "Vợt cầu lông Yonex", "Bơm xe đạp",
            "Găng boxing", "Bộ tạ tay", "Thảm yoga", "Băng bảo vệ gối",
            "Kính bơi chống UV",
        ],
        "product_pool": [
            "Bình nước thể thao", "Băng quấn cổ chân", "Găng tay gym",
            "Túi đựng giày", "Đồng hồ bấm giờ", "Máy đo nhịp tim",
            "Balo leo núi", "Dây nhảy", "Bộ tập resistance band",
            "Kem chống nắng thể thao", "Xịt giảm đau", "Nước tăng lực",
            "Găng bảo vệ cổ tay", "Bao cát tập boxing", "Kính bảo hộ thể thao",
        ],
        "occupations": [
            "Huấn luyện viên", "Giáo viên thể dục", "Shipper",
            "Kỹ sư", "Nhân viên văn phòng", "Sinh viên",
        ],
    },
    "Mom & Baby": {
        "seed_products": [
            "Sữa Abbott Grow", "Tã Pampers Size M", "Bình sữa Philips Avent",
            "Máy hâm sữa", "Ghế rung cho bé", "Xe tập đi",
            "Bỉm quần Drypers", "Sữa tắm cho bé", "Khăn ướt Baby Chop",
            "Bánh ăn dặm",
        ],
        "product_pool": [
            "Máy hút sữa", "Áo yếm", "Gối chống trẹo đầu",
            "Bô bé", "Nhiệt kế bọ tai", "Sữa công thức",
            "Bột ăn dặm", "Nước rửa bát sữa", "Cốc sippy",
            "Yến mạch cho mẹ", "Vitamin cho mẹ sau sinh", "Áo choàng tắm bé",
            "Kẹp mũi cho bé", "Bộ ga giường cũi", "Đệm phao bơi trẻ em",
        ],
        "occupations": [
            "Mẹ đơn thân", "Nhân viên văn phòng", "Giám đốc kinh doanh",
            "Kế toán", "Y tá", "Giáo viên mầm non",
        ],
    },
    "Home Appliances": {
        "seed_products": [
            "Máy lọc không khí Xiaomi", "Robot hút bụi Ecovacs",
            "Nồi chiên không dầu Philips", "Máy xay sinh tố Ninja",
            "Bàn ủi hơi nước", "Máy giặt LG 8kg", "Tủ lạnh Samsung Inverter",
            "Lò vi sóng Sharp", "Máy lọc nước RO", "Quạt hơi nước",
        ],
        "product_pool": [
            "Bộ chia nguồn", "Dây nối đất", "Kệ để máy giặt",
            "Khăn lau bếp", "Nước tẩy đa năng", "Hộp đựng thực phẩm",
            "Bàn ủi duỗi tóc", "Máy sấy tóc", "Bình nước siêu nóng",
            "Dụng cụ rửa xe", "Bộ vệ sinh máy hút bụi", "Găng cao su",
            "Chổi phủi bụi", "Xô đựng nước gấp gọn", "Đèn ngủ cảm biến",
        ],
        "occupations": [
            "Nội trợ", "Kỹ sư điện", "Nhân viên văn phòng",
            "Giám đốc", "Giáo viên", "Bác sĩ",
        ],
    },
    "Beauty": {
        "seed_products": [
            "Serum Vitamin C", "Kem chống nắng Skin Aqua",
            "Sữa rửa mặt CeraVe", "Kem dưỡng ẩm La Roche-Posay",
            "Son tint Romand", "Mặt nạ giấy Mediheal", "Nước hoa Chloe",
            "Keo Wax lông", "Dầu gội trị gàu", "Tẩy tế bào chết body",
        ],
        "product_pool": [
            "Bông tẩy trang", "Máy rửa mặt", "Kem nền trang điểm",
            "Phấn má hồng", "Bút kẻ mắt", "Mascara chống lem",
            "Sữa tắm trắng", "Kem tẩy lông", "Dưỡng tóc serum",
            "Nước hoa hồng toner", "Kem mắt chống thâm", "Dầu dưỡng môi",
            "Khẩu trang làm trắng da", "Kem tẩy nám", "Xịt khoáng cấp ẩm",
        ],
        "occupations": [
            "Nhân viên trang điểm", "Streamer làm đẹp", "Y tá thẩm mỹ",
            "Nhân viên văn phòng", "Sinh viên", "Freelancer",
        ],
    },
    "Books": {
        "seed_products": [
            "Đắc Nhân Tâm", "Sách Tư Duy Nhanh và Chậm",
            "Harry Potter Box Set", "Bộ sách Người Trẻ Tuổi",
            "Truyện Tranh One Piece Tập 98", "Sách Nấu Ăn Việt Nam",
            "Từ Điển Anh-Việt", "Sách Tâm Lý Học Đám Đông",
            "Atlas Thế Giới", "Sách Kỹ Năng Giao Tiếp",
        ],
        "product_pool": [
            "Kệ sách gỗ 5 tầng", "Đèn đọc sách kẹp", "Bìa bọc sách",
            "Bookmark lụa", "Bút highlight nhiều màu", "Sổ tay A5",
            "Giấy note dán", "Máy đọc sách Kindle", "Hộp đựng sách",
            "Gối đọc sách", "Bộ thước kẻ", "Bút gel các màu",
            "Dây ruy băng đánh dấu", "Ghim bấm sách", "Đèn pin đọc sách mini",
        ],
        "occupations": [
            "Sinh viên", "Giáo viên", "Nhà văn", "Biên tập viên",
            "Kế toán", "Luật sư",
        ],
    },
    "Pets": {
        "seed_products": [
            "Thức ăn Royal Canin cho mèo", "Chuồng cho chó cỡ trung",
            "Bàn chải lông cho mèo", "Xương gặm cho chó", "Sữa tắm cho chó",
            "Vòng cổ có chuông", "Bình nước tự động cho mèo", "Đồ chơi bóng cho chó",
            "Thuốc xổ giun cho mèo", "Balo vận chuyển thú cưng",
        ],
        "product_pool": [
            "Thức ăn hạt cho hamster", "Cát vệ sinh mèo", "Tã cho chó bệnh",
            "Kem dưỡng chân", "Khay cát có nắp", "Máy hút lông",
            "Bình sữa cho chó con", "Thảm giặt chân", "Vòng đeo cổ LED",
            "Máy cắt móng tự động", "Thuốc nhỏ tai", "Bình xịt xua côn trùng",
            "Đệm nằm cho thú cưng", "Dây dắt co giãn", "Balo đeo ngực cho mèo",
        ],
        "occupations": [
            "Y tá thú y", "Nhân viên pet shop", "Freelancer",
            "Nhân viên văn phòng", "Sinh viên", "Giám đốc",
        ],
    },
    "Automotive": {
        "seed_products": [
            "Honda Vision", "Toyota Vios", "Yamaha NVX",
            "Porsche 911 GT3", "Mercedes C-Class", "Xe đạp điện",
            "Kawasaki Z650", "Hyundai Tucson", "Ford Ranger",
            "Xiaomi Ninebot",
        ],
        "product_pool": [
            "Mũ bảo hiểm 3/4", "Găng tay lái xe máy", "Áo mưa phản quang",
            "Camera hành trình", "Gậy khởi động", "Bộ dụng cụ sửa xe",
            "Lốp dự phòng", "Bơm xe điện tử", "Tấm lót sàn xe",
            "Nước lau kính", "Gương chiếu hậu phụ", "Bạt che nắng ô tô",
            "Miếng dán cách nhiệt", "Đèn LED nội thất", "Ổ sạc USB xe hơi",
        ],
        "occupations": [
            "Tài xế xe tải", "Kỹ sư ô tô", "Shipper", "Giám đốc",
            "Bác sĩ", "Luật sư",
        ],
    },
}


# ── helpers ───────────────────────────────────────────────────────────────────

def _prompt_chat(domain: str, items: list[dict]) -> str:
    """Build a gpt-4o-mini prompt for the conversational / consulting section."""
    lines = "\n".join(
        json.dumps({
            "instruction": "Hãy tư vấn sản phẩm cho khách hàng này một cách lịch sự, thân thiện và chuyên nghiệp.",
            "input":  item["input_text"],          # natural text string only
            "output": "[VIẾT CÂU TƯ VẤN Ở ĐÂY – 2-3 câu, TIẾNG VIỆT, giọng thân thiện]",
        }, ensure_ascii=False)
        for item in items
    )
    return f"""Bạn là chuyên gia tư vấn bán hàng e-commerce. Tạo {len(items)} dòng JSONL.

QUY TẮC BẮT BUỘC:
- Mỗi dòng phải là JSON hợp lệ: {{"instruction":"...","input":"...","output":"..."}}
- KHÔNG thêm dòng trống, dấu phân cách, hay markdown code block
- Mỗi dòng một JSON, xuống dòng ngay sau dấu }}

PHẦN TỪNG DÒNG (chỉ thay phần output, giữ nguyên instruction và input):
{lines}

YÊU CẦU output:
- VIẾT BẰNG TIẾNG VIỆT, giọng tư vấn thân thiện như nhân viên cửa hàng
- Phân tích nhu cầu dựa trên NGHỀ NGHIỆP + SỞ THÍCH + SẢN PHẨM ĐÃ MUA trong input
- Gợi ý 2-3 sản phẩm BỔ SUNG HỢP LÝ (phụ kiện, sản phẩm tương thích)
- TUYỆT ĐỐI KHÔNG copy nguyên câu từ input
- KHÔNG bao gồm giá tiền
- Mỗi dòng phải KHÁC NHAU về cấu trúc và nội dung
- Ví dụ output TỐT: "Chào bạn! Dựa trên sở thích {items[0]["so_thich"]} và việc bạn mới mua {items[0]["san_pham_mua_gan_day"]}, mình gợi ý bạn thử thêm ốp lưng chống sốc và cáp sạc nhanh nhé!"
"""


def _prompt_extraction(domain: str, items: list[dict]) -> str:
    """Build a gpt-4o-mini prompt for the strict keyword extraction section."""
    lines = "\n".join(
        json.dumps({
            "instruction": "Bạn là hệ thống trích xuất. Tuyệt đối KHÔNG giao tiếp. Chỉ xuất ra danh sách tên sản phẩm, cách nhau bằng dấu phẩy.",
            "input":  item["input_text"],          # natural text string only
            "output": "[DANH SÁCH 3 SẢN PHẨM CÁCH NHAU BẰNG DẤU PHẨY, TIẾNG VIỆT]",
        }, ensure_ascii=False)
        for item in items
    )
    return f"""Bạn là hệ thống trích xuất sản phẩm e-commerce. Tạo {len(items)} dòng JSONL.

QUY TẮC BẮT BUỘC:
- Mỗi dòng phải là JSON hợp lệ: {{"instruction":"...","input":"...","output":"..."}}
- KHÔNG thêm dòng trống, dấu phân cách, hay markdown code block
- Mỗi dòng một JSON, xuống dòng ngay sau dấu }}

PHẦN TỪNG DÒNG (chỉ thay phần output, giữ nguyên instruction và input):
{lines}

YÊU CẦU output TUYỆT ĐỐI:
- CHỈ xuất ra danh sách 3 sản phẩm BỔ SUNG HỢP LÝ (phụ kiện, tương thích, bổ trợ)
- Cách nhau bằng dấu phẩy, VIẾT BẰNG TIẾNG VIỆT
- TUYỆT ĐỐI KHÔNG chứa câu văn, giải thích, dấu chấm, hay bất kỳ ký tự nào khác ngoài tên sản phẩm và dấu phẩy
- Sản phẩm gợi ý phải CÓ LOGIC THỰC TẾ dựa trên SỞ THÍCH và SẢN PHẨM ĐÃ MUA trong input
- Mỗi dòng phải KHÁC NHAU

VÍ DỤ output HỢP LỆ:   "chuột không dây, balo chống sốc, giá đỡ laptop"
VÍ DỤ output SAI:      "Dưới đây là gợi ý cho bạn: chuột không dây"
VÍ DỤ output SAI:      "chuột không dây, balo chống sốc."       ← có dấu chấm
VÍ DỤ output SAI:      "I recommend chuột không dây, balo"      ← có tiếng Anh
"""


def _build_input_items(
    domain: str, seed_products: list[str], occupations: list[str]
) -> list[dict]:
    """Build input dicts with a hardcoded lifestyle interest + plain-text input string."""
    items = []
    for _ in range(BATCH_SIZE):
        prod    = random.choice(seed_products)
        occ     = random.choice(occupations)
        interest = random.choice(INTERESTS_LIST)          # ← hardcoded list only
        input_text = (
            f"Nghề nghiệp: {occ}. "
            f"Sở thích: {interest}. "
            f"Lịch sử mua hàng: {prod}. "
            f"Khách cần tư vấn mua thêm phụ kiện."
        )
        items.append({
            "nghe_nghiep":        occ,
            "so_thich":           interest,
            "san_pham_mua_gan_day": prod,
            "cau_hoi":           f"Tôi vừa mua {prod}. Bạn gợi ý cho tôi thêm sản phẩm gì phù hợp?",
            "input_text":         input_text,   # used by prompts below
        })
    return items


def _call_openai(prompt: str, retries: int = 3, delay: float = 2.0) -> str:
    """Call gpt-4o-mini with retry and exponential back-off."""
    for attempt in range(retries):
        try:
            response = CLIENT.chat.completions.create(
                model=MODEL,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a dataset generator. "
                            "Output ONLY valid JSONL — one JSON object per line, "
                            "no code fences, no markdown, no trailing commas, no comments."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
                max_tokens=4096,
            )
            content = response.choices[0].message.content or ""
            # Strip markdown fences if the model accidentally wraps with ```json```
            content = content.strip()
            if content.startswith("```"):
                lines = content.splitlines()
                if lines[0].startswith("```"):
                    lines = lines[1:]
                if lines and lines[-1].strip().startswith("```"):
                    lines = lines[:-1]
                content = "\n".join(lines).strip()
            return content
        except Exception as exc:  # broad on purpose (rate-limit, json decode, etc.)
            wait = delay * (2 ** attempt)
            print(f"  ⚠ Attempt {attempt + 1}/{retries} failed: {exc}", file=sys.stderr)
            if attempt < retries - 1:
                print(f"  ⏳ Retrying in {wait:.1f}s …", file=sys.stderr)
                time.sleep(wait)
            else:
                raise
    return ""  # unreachable


def _parse_and_append(text: str, file_handle) -> int:
    """Parse JSONL lines from raw LLM output and write to file. Returns line count."""
    lines   = text.splitlines()
    written = 0
    for raw_line in lines:
        stripped = raw_line.strip()
        if not stripped:
            continue
        try:
            obj = json.loads(stripped)
            if isinstance(obj, dict) and all(k in obj for k in ("instruction", "input", "output")):
                file_handle.write(json.dumps(obj, ensure_ascii=False) + "\n")
                written += 1
        except json.JSONDecodeError:
            # Try to recover single-line JSON embedded in noise
            start = stripped.find('{"')
            end   = stripped.rfind('"}') + 2
            if start != -1 and end > start:
                try:
                    obj = json.loads(stripped[start:end])
                    if isinstance(obj, dict) and all(k in obj for k in ("instruction", "input", "output")):
                        file_handle.write(json.dumps(obj, ensure_ascii=False) + "\n")
                        written += 1
                except json.JSONDecodeError:
                    pass   # skip unparsable line
    return written


# ── main generation ───────────────────────────────────────────────────────────

def generate():
    OUTPUT_FILE.unlink(missing_ok=True)

    with OUTPUT_FILE.open("w", encoding="utf-8") as fout:
        total_generated = 0

        # ── Part 1: Chat / Consulting ─────────────────────────────────────────
        print("\n🟢 Part 1 – Conversational / Consulting (1500 rows)")
        chat_per_domain = PART_SIZES["chat"] // len(DOMAINS)   # 150

        for domain in DOMAINS:
            dd       = DOMAIN_DATA[domain]
            print(f"\n  📦 Domain: {domain}")
            batches  = math.ceil(chat_per_domain / BATCH_SIZE)

            for b in range(batches):
                items = _build_input_items(domain, dd["seed_products"], dd["occupations"])
                prompt = _prompt_chat(domain, items[:BATCH_SIZE])
                print(f"    Batch {b+1}/{batches} ({len(items)} items) …", end=" ", flush=True)

                raw    = _call_openai(prompt)
                count  = _parse_and_append(raw, fout)
                total_generated += count
                print(f"✅ wrote {count} lines (total: {total_generated})")

        # ── Part 2: Strict Keyword Extraction ─────────────────────────────────
        print("\n🟡 Part 2 – Strict Keyword Extraction (1500 rows)")
        extr_per_domain = PART_SIZES["extraction"] // len(DOMAINS)   # 150

        for domain in DOMAINS:
            dd       = DOMAIN_DATA[domain]
            print(f"\n  📦 Domain: {domain}")
            batches  = math.ceil(extr_per_domain / BATCH_SIZE)

            for b in range(batches):
                items = _build_input_items(domain, dd["seed_products"], dd["occupations"])
                prompt = _prompt_extraction(domain, items[:BATCH_SIZE])
                print(f"    Batch {b+1}/{batches} ({len(items)} items) …", end=" ", flush=True)

                raw    = _call_openai(prompt)
                count  = _parse_and_append(raw, fout)
                total_generated += count
                print(f"✅ wrote {count} lines (total: {total_generated})")

    print(f"\n{'='*60}")
    print(f"  Written {total_generated} JSONL rows to {OUTPUT_FILE}")
    shuffle_lines(OUTPUT_FILE)
    print(f"  Shuffled → final_dataset.jsonl is ready!")
    print(f"{'='*60}\n")


# ── shuffle ───────────────────────────────────────────────────────────────────

def shuffle_lines(path: Path) -> None:
    """In-place Fisher-Yates shuffle of a JSONL file."""
    lines = path.read_text(encoding="utf-8").splitlines()
    random.shuffle(lines)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


# ── entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key:
        print("❌  OPENAI_API_KEY is not set.", file=sys.stderr)
        print("    Copy  .env.example → .env  and fill in your key.", file=sys.stderr)
        sys.exit(1)

    print("🚀 Starting dataset generation …")
    print(f"    Model : {MODEL}")
    print(f"    Target: {TOTAL} rows  ({PART_SIZES['chat']} chat + {PART_SIZES['extraction']} extraction)")
    print(f"    Domains: {', '.join(DOMAINS)}")
    print()
    generate()
