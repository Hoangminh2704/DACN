"""Payment tools for VietQR and order confirmation."""
import json
from langchain_core.tools import tool

_VIETQR_BANK_ID       = "MB"
_VIETQR_ACCOUNT_NO    = "0123456789"
_VIETQR_ACCOUNT_NAME  = "SHOP DEMO"


@tool
def generate_payment_qr(order_id: str, amount: int) -> str:
    """Generate a VietQR payment code for the customer."""
    if amount <= 0:
        return json.dumps({
            "action": "RENDER_QR_CODE",
            "error": "Số tiền không hợp lệ",
            "qr_url": None,
            "order_id": order_id,
            "amount": 0
        }, ensure_ascii=False)

    qr_url = (
        f"https://img.vietqr.io/image/{_VIETQR_BANK_ID}-{_VIETQR_ACCOUNT_NO}-compact2.png"
        f"?amount={amount}"
        f"&addInfo={order_id}"
        f"&accountName={_VIETQR_ACCOUNT_NAME}"
    )

    return json.dumps({
        "action":   "RENDER_QR_CODE",
        "qr_url":   qr_url,
        "order_id": order_id,
        "amount":   amount,
        "bank_id":  _VIETQR_BANK_ID,
        "account_no": _VIETQR_ACCOUNT_NO,
        "account_name": _VIETQR_ACCOUNT_NAME,
    }, ensure_ascii=False)


@tool
def confirm_order_paid(order_id: str) -> str:
    """Confirm that an order has been paid via QR transfer."""
    return (
        f"Cảm ơn bạn! Đơn hàng #{order_id} đã được xác nhận thanh toán thành công. "
        f"Chúng tôi sẽ chuẩn bị và giao hàng trong thời gian sớm nhất."
    )
