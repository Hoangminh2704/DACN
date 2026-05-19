import http from "k6/http";
import { check, sleep } from "k6";

// Cấu hình kịch bản đẩy tải (Ramp-up)
export const options = {
  stages: [
    { duration: "10s", target: 10 }, // Lên 10 user
    { duration: "20s", target: 20 }, // Ép lên 20 user
    { duration: "10s", target: 0 }, // Xả tải
  ],
};

export default function () {
  // THAY MÃ STORE_ID CỦA BẠN VÀO ĐÂY
  const storeId = "2e4ccec8-b3b3-461a-affa-156052b5ecf9";

  // Gọi API lấy danh sách sản phẩm
  const res = http.get(
    `http://localhost:4000/api/products?storeId=${storeId}&limit=10&page=1`,
  );
  // Kiểm tra xem hệ thống có trả về thành công không (Không bị sập 500 hoặc Timeout)
  check(res, {
    "Trạng thái là 200 OK": (r) => r.status === 200,
    "Tốc độ phản hồi < 800ms": (r) => r.timings.duration < 800,
  });

  // Giả lập khách hàng lướt xem web 1 giây rồi mới thao tác tiếp
  sleep(1);
}
