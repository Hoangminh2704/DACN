import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "10s", target: 10 },
    { duration: "20s", target: 20 },
    { duration: "10s", target: 0 },
  ],
};

export default function () {
  // Update with your storeId
  const storeId = "2e4ccec8-b3b3-461a-affa-156052b5ecf9";

  const res = http.get(
    `http://localhost:4000/api/products?storeId=${storeId}&limit=10&page=1`,
  );
  check(res, {
    "Status 200 OK": (r) => r.status === 200,
    "Response < 800ms": (r) => r.timings.duration < 1000,
  });

  sleep(1);
}
