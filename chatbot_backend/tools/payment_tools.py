"""
Payment Tools — VietQR generation and order payment confirmation.

Tools:
  - generate_payment_qr : Generate VietQR code URL for an order
  - confirm_order_paid  : Mark an order as PAID in the database
"""
import json
from langchain_core.tools import tool

# ── VietQR Configuration (Demo) ──────────────────────────────────────────────
_VIETQR_BANK_ID       = "MB"
_VIETQR_ACCOUNT_NO    = "0123456789"
_VIETQR_ACCOUNT_NAME  = "SHOP DEMO"


@tool
def generate_payment_qr(order_id: str, amount: int) -> str:
    """
    Generate a VietQR payment code for the customer to scan and pay.

    Use this tool AFTER creating a draft order when the user chooses QR/Bank Transfer
    as their payment method.

    Args:
        order_id: The order ID to include in the payment reference.
                  Example: "DH12345" or "ORD-001"
        amount:   Payment amount in VND (integer).
                  Example: 22990000 for 22,990,000 VND

    Returns:
        JSON string with action="RENDER_QR_CODE" for the frontend to display.

    IMPORTANT:
      - ALWAYS call this tool when user selects QR Code payment
      - The frontend will display the QR code and a confirmation button
      - NEVER skip this step even for small amounts
    """
    if amount <= 0:
        return json.dumps({
            "action": "RENDER_QR_CODE",
            "error": "Số tiền không hợp lệ",
            "qr_url": None,
            "order_id": order_id,
            "amount": 0
        }, ensure_ascii=False)

    # Build VietQR URL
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
    """
    Confirm that an order has been paid via QR Code transfer.

    Call this tool ONLY after the customer confirms they have completed the transfer.
    This simulates updating the order status to 'PAID' in the database.

    Args:
        order_id: The order ID that was paid.
                  Example: "DH12345" or "ORD-001"

    Returns:
        Success message confirming the payment was recorded.

    IMPORTANT:
      - Only call this tool when the customer explicitly confirms payment
      - Wait for customer to say something like "đã chuyển khoản xong" or "đã thanh toán"
      - Thank the customer after successfully confirming payment
    """
    # In production, this would update the database
    # For demo purposes, we simulate a successful update
    return (
        f"Cảm ơn bạn! Đơn hàng #{order_id} đã được xác nhận thanh toán thành công. "
        f"Chúng tôi sẽ chuẩn bị và giao hàng trong thời gian sớm nhất."
    )
