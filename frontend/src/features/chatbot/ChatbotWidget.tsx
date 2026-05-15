import React, {
  useState,
  type FormEvent,
  useRef,
  useEffect,
  useCallback,
} from "react";
import "./ChatbotWidget.css";
import ChatMessageBubble from "./components/ChatMessageBubble";
import ImagePreviewBubble from "./components/ImagePreviewBubble";
import ProductResultBubble from "./components/ProductResultBubble";
import VoiceInput from "./components/VoiceInput/VoiceInput";
import type { Product } from "./components/ProductResultBubble";
import { useStore } from "@shared/contexts/StoreContext";

// ─── Types ───────────────────────────────────────────────────────────────────

type ChatItem =
  | { id: number; sender: "user" | "bot"; type: "text"; text: string }
  | {
      id: number;
      sender: "user" | "bot";
      type: "image";
      src: string;
      pending?: boolean;
    }
  | { id: number; sender: "bot"; type: "products"; products: Product[] }
  | {
      id: number;
      sender: "bot";
      type: "order_card";
      orderId: number;
      details: DraftOrderDetails;
      status: "pending" | "confirming" | "success" | "error";
      error?: string;
    };

type DraftOrderDetails = {
  product_name: string;
  price: number;
  quantity: number;
  variant_info: string;
  store_id?: string;
  product_id?: number | string;
};

type DraftOrderPayload = {
  action: "RENDER_ORDER_CARD";
  details: DraftOrderDetails;
};

type ApiProduct = {
  id: number | string;
  name?: string | null;
  price?: number | null;
  imageUrl?: string | null;
  score?: number | null;
  slug?: string | null;
  link?: string | null;
};

// ─── Chat persistence ─────────────────────────────────────────────────────────

const makeDefaultWelcome = (storeName?: string): ChatItem[] => [
  {
    id: 1,
    sender: "bot",
    type: "text",
    text: storeName
      ? `Chào bạn! Mình là trợ lý bán hàng của ${storeName}. Bạn cần tư vấn sản phẩm hoặc muốn đặt hàng?`
      : "Chào bạn! Mình là trợ lý bán hàng. Bạn cần tư vấn sản phẩm hoặc muốn đặt hàng?",
  },
];

/**
 * Multi-tenant safe localStorage key.
 * Each store gets its own isolated history.
 */
const getStorageKey = (storeId: string | undefined): string =>
  `chat_history_${storeId ?? "default"}`;

/** Load parsed history from localStorage, or fall back to the welcome message. */
const loadHistory = (key: string, storeName?: string): ChatItem[] => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return makeDefaultWelcome(storeName);
    const parsed = JSON.parse(raw) as ChatItem[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return makeDefaultWelcome(storeName);
  } catch {
    return makeDefaultWelcome(storeName);
  }
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const normalizeProduct = (p: ApiProduct): Product => ({
  id: p.id,
  name: p.name ?? "Sản phẩm",
  price: typeof p.price === "number" ? p.price : 0,
  imageUrl: p.imageUrl ?? undefined,
  score: p.score ?? undefined,
  slug: p.slug ?? undefined,
  link: p.link ?? undefined,
});

/**
 * Extract RENDER_ORDER_CARD JSON from a string that may contain surrounding text.
 * Tries direct JSON.parse first, then falls back to substring extraction.
 */
const parseDraftOrder = (content: string): DraftOrderPayload | null => {
  const trimmed = content.trim();

  // Fast path: clean JSON
  try {
    const parsed = JSON.parse(trimmed) as DraftOrderPayload;
    if (parsed?.action === "RENDER_ORDER_CARD" && parsed.details) {
      return parsed;
    }
  } catch {
    // fall through
  }

  // Slow path: find JSON object anywhere in the string
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const candidate = trimmed.slice(start, end + 1);
    try {
      const parsed = JSON.parse(candidate) as DraftOrderPayload;
      if (parsed?.action === "RENDER_ORDER_CARD" && parsed.details) {
        return parsed;
      }
    } catch {
      // not a valid JSON
    }
  }

  return null;
};

/** Format a number as Vietnamese Dong currency */
const formatVND = (amount: number): string =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    amount,
  );

// ─── Order API ────────────────────────────────────────────────────────────────

const NODE_API = "http://localhost:4000";
const CHATBOT_API = "http://127.0.0.1:8000";

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem("auth_token");
  return token
    ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
    : { "Content-Type": "application/json" };
};

interface AddressResponse {
  success: boolean;
  data?: Array<{
    id: number;
    name: string;
    phone: string;
    fullAddress: string;
    isDefault: boolean;
  }>;
  error?: string;
}

type AddressItem = NonNullable<AddressResponse["data"]>[number];

/** Fetch the user's addresses to find the default one */
const fetchDefaultAddress = async (): Promise<AddressItem | null> => {
  const token = localStorage.getItem("auth_token");
  if (!token) return null;

  try {
    const resp = await fetch(`${NODE_API}/api/customer/addresses`, {
      headers: getAuthHeaders(),
    });
    if (!resp.ok) return null;
    const json: AddressResponse = await resp.json();
    if (!json.success || !json.data) return null;
    // Prefer default, fall back to first
    return json.data.find((a) => a.isDefault) ?? json.data[0] ?? null;
  } catch {
    return null;
  }
};

interface CreateOrderPayload {
  storeId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address: string;
  total: number;
  items: Array<{
    id: number | string;
    productName: string;
    price: number;
    quantity: number;
    variant_info?: string;
  }>;
}

interface CreateOrderResponse {
  id?: string;
  error?: string;
  address?: string;
}

/** Call the Node.js backend to create a real order */
const createOrder = async (
  payload: CreateOrderPayload,
): Promise<CreateOrderResponse> => {
  const resp = await fetch(`${NODE_API}/api/orders`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (resp.status === 400) {
    const json = await resp.json().catch(() => ({}));
    return { error: json.error ?? "Yêu cầu không hợp lệ." };
  }

  if (!resp.ok) {
    return { error: "Không thể tạo đơn hàng. Vui lòng thử lại." };
  }

  const order = await resp.json();
  return { id: order.id };
};

// ─── Component ────────────────────────────────────────────────────────────────

export const ChatbotWidget: React.FC = () => {
  const { store } = useStore();

  // ── Lazy initial state — read from localStorage on first render ─────────────
  const storageKey = getStorageKey(store?.id);
  const sessionKey = `chat_session_${store?.id ?? "default"}`;

  // Detect full page reload (F5) so we can clear persisted chat only on reload.
  const isPageReload = (() => {
    try {
      const navEntries =
        performance.getEntriesByType &&
        performance.getEntriesByType("navigation");
      if (navEntries && navEntries.length > 0) {
        return navEntries[0].type === "reload";
      }
      // Fallback for older browsers
      if (
        (performance as any).navigation &&
        (performance as any).navigation.type !== undefined
      ) {
        // 1 === TYPE_RELOAD
        return (performance as any).navigation.type === 1;
      }
    } catch {
      // ignore
    }
    return false;
  })();

  if (isPageReload) {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }

  const [items, setItems] = useState<ChatItem[]>(() =>
    loadHistory(storageKey, store?.name),
  );
  const [sessionId, setSessionId] = useState<string>(() => {
    const stored = localStorage.getItem(sessionKey);
    if (stored) return stored;
    const newId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(sessionKey, newId);
    return newId;
  });
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, setPendingImageId] = useState<number | null>(null);
  const [pendingImageSrc, setPendingImageSrc] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // ── Auto-save: persist to localStorage whenever history changes ─────────────
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Storage full or unavailable — fail silently
    }
  }, [items, storageKey]);

  // ── Auto-scroll ──────────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [items]);

  // ── Reset chat when switching stores ──────────────────────────────────────────
  useEffect(() => {
    // When user navigates into a different shop, reset UI history and session.
    try {
      const key = getStorageKey(store?.id);
      // Clear persisted history for this store to ensure a fresh chat on entry
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }

    // Reset in-memory items to welcome for the new store
    setItems(makeDefaultWelcome(store?.name));

    // Generate a new session id for the new store
    try {
      const newSession = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      const sk = `chat_session_${store?.id ?? "default"}`;
      localStorage.setItem(sk, newSession);
      setSessionId(newSession);
    } catch {
      // ignore
    }
  }, [store?.id]);

  // ── Voice input ─────────────────────────────────────────────────────────────
  const handleVoiceTranscript = useCallback((text: string) => {
    setInputValue(text);
  }, []);

  // ── Replace a pending order_card with an updated one ─────────────────────────
  const updateOrderCard = (orderId: number, patch: Partial<ChatItem>) => {
    setItems((prev) =>
      prev.map((it) =>
        it.type === "order_card" && it.orderId === orderId
          ? ({ ...it, ...patch } as ChatItem)
          : it,
      ),
    );
  };

  // ── Main send handler ───────────────────────────────────────────────────────
  const handleSendText = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() && !pendingImageSrc) return;
    if (isLoading) return;

    const id = Date.now();
    const text = inputValue.trim();

    if (text) {
      setItems((prev) => [...prev, { id, sender: "user", type: "text", text }]);
    }
    setInputValue("");
    setIsLoading(true);

    try {
      // ── Image search path ─────────────────────────────────────────────────
      if (pendingImageSrc) {
        setItems((prev) =>
          prev.map((it) =>
            it.type === "image" && it.pending ? { ...it, pending: false } : it,
          ),
        );

        const resp = await fetch(`${CHATBOT_API}/image-search`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: pendingImageSrc,
            query: text,
            storeId: store?.id,
          }),
        });

        if (!resp.ok) {
          const body = await resp.json().catch(() => null);
          setItems((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              sender: "bot",
              type: "text",
              text:
                body?.error ?? "Không thể xử lý ảnh. Vui lòng thử ảnh khác.",
            },
          ]);
        } else {
          const json = await resp.json();
          const results = ((json?.results ?? []) as ApiProduct[]).map(
            normalizeProduct,
          );
          if (!results.length) {
            setItems((prev) => [
              ...prev,
              {
                id: Date.now() + 2,
                sender: "bot",
                type: "text",
                text:
                  json?.warning ?? "Không tìm thấy sản phẩm phù hợp từ ảnh.",
              },
            ]);
          } else {
            setItems((prev) => [
              ...prev,
              {
                id,
                sender: "bot",
                type: "products",
                products: results,
              },
            ]);
          }
        }

        setPendingImageId(null);
        setPendingImageSrc(null);
        setIsLoading(false);
        return;
      }

      // ── Text path: call FastAPI multi-agent backend ─────────────────────────
      try {
        if (!store?.id) {
          setItems((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              sender: "bot",
              type: "text",
              text: "⚠️ Bạn cần chọn cửa hàng trước khi chat để hệ thống tìm đúng sản phẩm.",
            },
          ]);
          return;
        }

        const resp = await fetch(`${CHATBOT_API}/ask-multi-agent`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: text,
            storeId: store?.id,
            sessionId,
          }),
        });

        if (!resp.ok) {
          throw new Error(`API error: ${resp.status}`);
        }

        const data = await resp.json();
        if (data?.error) {
          throw new Error(data.error);
        }

        const answer =
          data.answer ?? data.reply ?? "Mình không thể trả lời câu hỏi này.";
        const products = Array.isArray(data.products)
          ? (data.products as ApiProduct[]).map(normalizeProduct)
          : [];

        setItems((prev) => {
          const next: ChatItem[] = [...prev];
          const baseId = Date.now();
          if (answer.trim()) {
            next.push({
              id: baseId + 1,
              sender: "bot",
              type: "text",
              text: answer,
            });
          }
          if (products.length > 0) {
            next.push({
              id: baseId + 2,
              sender: "bot",
              type: "products",
              products,
            });
          }
          return next;
        });
      } catch (err) {
        console.error("chat API error", err);
        setItems((prev) => [
          ...prev,
          {
            id: Date.now() + 10,
            sender: "bot",
            type: "text",
            text: "Xin lỗi, mất kết nối tới AI Server. Vui lòng thử lại!",
          },
        ]);
      }
    } catch (err) {
      console.error("send error", err);
      setItems((prev) => [
        ...prev,
        {
          id: Date.now() + 10,
          sender: "bot",
          type: "text",
          text: "Oops! Có lỗi xảy ra, vui lòng thử lại.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Confirm Order ───────────────────────────────────────────────────────────
  const handleConfirmOrder = async (
    details: DraftOrderDetails,
    orderId: number,
  ) => {
    // 1) Mark card as "confirming" (loading spinner)
    updateOrderCard(orderId, { status: "confirming" });

    const storeId = details.store_id ?? (store?.id as string | undefined);

    // 2) ── CHECK AUTH ──────────────────────────────────────────────────────────
    const authToken = localStorage.getItem("auth_token");
    if (!authToken) {
      updateOrderCard(orderId, {
        status: "error",
        error:
          "⚠️ Bạn cần đăng nhập để đặt hàng qua chatbot.\n\n" +
          "👉 Vui lòng đăng nhập / đăng ký tài khoản trước, sau đó quay lại đặt hàng nhé!",
      });
      return;
    }

    // 3) ── FETCH PRICE + PRODUCT ID (legacy fallback — price now comes from backend) ──
    let productId: number | string | undefined;
    let price = details.price ?? 0;

    try {
      const resp = await fetch(`${CHATBOT_API}/ask-multi-agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `Giá và thông tin của sản phẩm: ${details.product_name}`,
          storeId: storeId,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();

        // Try JSON payload
        const parsed = parseDraftOrder(data.answer ?? "");
        if (parsed) {
          price = parsed.details.price ?? price;
          productId = parsed.details.product_id ?? productId;
        }

        // Fallback: extract price from text "22.990.000đ"
        if (!price) {
          const match = (data.answer ?? "").match(/(\d[\d.,]*)\s*đ/);
          if (match) {
            price = parseFloat(match[1].replace(/\./g, ""));
          }
        }
      }
    } catch {
      // Non-fatal — continue with price from backend
    }

    const total = price * details.quantity;

    // 4) ── FETCH DEFAULT ADDRESS ───────────────────────────────────────────────
    const address = await fetchDefaultAddress();

    if (!address) {
      // No address registered yet
      updateOrderCard(orderId, {
        status: "error",
        error:
          "⚠️ Bạn chưa có địa chỉ giao hàng trong tài khoản.\n\n" +
          "👉 Vui lòng thêm địa chỉ giao hàng trước khi đặt hàng.\n" +
          "Nhấn nút bên dưới để thêm địa chỉ:",
      });
      return;
    }

    // 5) ── CREATE REAL ORDER ──────────────────────────────────────────────────
    const payload: CreateOrderPayload = {
      storeId: storeId ?? "",
      customerName: address.name,
      customerPhone: address.phone,
      address: address.fullAddress,
      total: total + 20000,
      items: [
        {
          id: productId ?? 0,
          productName: details.product_name,
          price,
          quantity: details.quantity,
          variant_info: details.variant_info ?? undefined,
        },
      ],
    };

    const result = await createOrder(payload);

    if (result.error) {
      updateOrderCard(orderId, {
        status: "error",
        error: `❌ ${result.error}`,
      });
      return;
    }

    // 6) ── SUCCESS ─────────────────────────────────────────────────────────────
    updateOrderCard(orderId, { status: "success" });

    setItems((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        sender: "bot",
        type: "text",
        text: `✅ Đơn hàng #${result.id} đã được đặt thành công! Cảm ơn bạn đã mua sắm tại ShopSphere.\n\n📦 Bạn có thể xem đơn hàng tại trang "Đơn hàng của tôi".`,
      },
    ]);
  };

  // ── Open address page ───────────────────────────────────────────────────────
  const handleAddAddress = () => {
    window.location.href = "http://localhost:5173/customer/addresses";
  };

  // ── Toggle chat ──────────────────────────────────────────────────────────────
  // ── Toggle chat (open/close) — items are restored from localStorage automatically ──
  const toggleChat = () => {
    setIsOpen((v) => !v);
  };

  // ── Image upload ─────────────────────────────────────────────────────────────
  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const id = Date.now();
      setPendingImageId(id);
      setPendingImageSrc(dataUrl);
      setItems((prev) => [
        ...prev,
        { id, sender: "user", type: "image", src: dataUrl, pending: true },
      ]);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    handleFileChange(f);
    if (e.target) (e.target as HTMLInputElement).value = "";
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="chatbot-widget">
      {!isOpen && (
        <button className="chat-bubble" onClick={toggleChat}>
          💬
        </button>
      )}

      {isOpen && (
        <div className="chat-window">
          {/* Header */}
          <div className="chat-header">
            <span>CSKH AI</span>
            <button className="close-btn" onClick={toggleChat}>
              ×
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {items.map((it) => {
              // ── Order Card ────────────────────────────────────────────────
              if (it.type === "order_card") {
                const { details, status, error } = it;

                if (status === "success") {
                  const total = details.price * details.quantity;
                  return (
                    <ChatMessageBubble key={it.id} sender="bot">
                      <div className="w-full max-w-sm rounded-2xl border border-green-200 bg-green-50 p-4 shadow-sm">
                        <div className="mb-2 flex items-center gap-2 text-green-700">
                          <span className="text-lg">✅</span>
                          <span className="text-sm font-bold">
                            Đặt hàng thành công!
                          </span>
                        </div>
                        <div className="space-y-1 text-sm text-gray-700">
                          <div className="font-medium">
                            {details.product_name}
                          </div>
                          {details.variant_info && (
                            <div className="text-xs text-gray-500">
                              {details.variant_info}
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Đơn giá:</span>
                            <span className="font-semibold text-red-600">
                              {formatVND(details.price)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>
                              Số lượng: <b>{details.quantity}</b>
                            </span>
                            <span className="font-semibold text-red-600">
                              {formatVND(total)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-3 text-xs text-green-600">
                          Cảm ơn bạn! Đơn hàng đang được xử lý.
                        </div>
                      </div>
                    </ChatMessageBubble>
                  );
                }

                if (status === "error") {
                  const total = details.price * details.quantity;
                  return (
                    <ChatMessageBubble key={it.id} sender="bot">
                      <div className="w-full max-w-sm rounded-2xl border border-red-100 bg-white p-4 shadow-sm">
                        <div className="mb-3 flex items-center gap-2 text-orange-600">
                          <span className="text-lg">🛒</span>
                          <span className="text-sm font-semibold">
                            Xác nhận đơn hàng
                          </span>
                        </div>

                        <div className="mb-3 space-y-1 text-sm text-gray-700">
                          <div className="font-medium">
                            {details.product_name}
                          </div>
                          {details.variant_info && (
                            <div className="text-xs text-gray-500">
                              {details.variant_info}
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Đơn giá:</span>
                            <span className="font-semibold text-red-600">
                              {formatVND(details.price)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>
                              Số lượng: <b>{details.quantity}</b>
                            </span>
                            <span className="font-semibold text-red-600">
                              {formatVND(total)}
                            </span>
                          </div>
                        </div>

                        <div className="mb-3 rounded-lg bg-orange-50 p-3 text-sm text-orange-700 whitespace-pre-line">
                          {error}
                        </div>

                        <button
                          type="button"
                          className="w-full rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                          onClick={handleAddAddress}
                        >
                          ➕ Thêm địa chỉ giao hàng
                        </button>
                      </div>
                    </ChatMessageBubble>
                  );
                }

                if (status === "confirming") {
                  const total = details.price * details.quantity;
                  return (
                    <ChatMessageBubble key={it.id} sender="bot">
                      <div className="w-full max-w-sm rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                        <div className="mb-3 flex items-center gap-2 text-blue-700">
                          <span className="text-lg">🛒</span>
                          <span className="text-sm font-semibold">
                            Xác nhận đơn hàng
                          </span>
                        </div>
                        <div className="mb-3 space-y-1 text-sm text-gray-700">
                          <div className="font-medium">
                            {details.product_name}
                          </div>
                          {details.variant_info && (
                            <div className="text-xs text-gray-500">
                              {details.variant_info}
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Đơn giá:</span>
                            <span className="font-semibold text-red-600">
                              {formatVND(details.price)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>
                              Số lượng: <b>{details.quantity}</b>
                            </span>
                            <span className="font-semibold text-red-600">
                              {formatVND(total)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled
                          className="w-full cursor-not-allowed rounded-xl bg-blue-300 px-4 py-2.5 text-sm font-semibold text-white"
                        >
                          <span className="inline-flex items-center gap-2">
                            <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                            Đang xử lý…
                          </span>
                        </button>
                      </div>
                    </ChatMessageBubble>
                  );
                }

                // status === "pending"
                const total = details.price * details.quantity;
                return (
                  <ChatMessageBubble key={it.id} sender="bot">
                    <div className="w-full max-w-sm rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                      <div className="mb-3 flex items-center gap-2 text-blue-700">
                        <span className="text-lg">🛒</span>
                        <span className="text-sm font-semibold">
                          Xác nhận đơn hàng
                        </span>
                      </div>
                      <div className="mb-3 space-y-1 text-sm text-gray-700">
                        <div className="font-medium">
                          {details.product_name}
                        </div>
                        {details.variant_info && (
                          <div className="text-xs text-gray-500">
                            {details.variant_info}
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>Đơn giá:</span>
                          <span className="font-semibold text-red-600">
                            {formatVND(details.price)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>
                            Số lượng: <b>{details.quantity}</b>
                          </span>
                          <span className="font-semibold text-red-600">
                            {formatVND(total)}
                          </span>
                        </div>
                      </div>
                      <div className="rounded-lg bg-blue-50 p-2.5 text-xs text-blue-600">
                        💡 Nhấn xác nhận để đặt hàng ngay.
                      </div>
                      <button
                        type="button"
                        className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                        onClick={() => handleConfirmOrder(details, it.orderId)}
                      >
                        Xác nhận đặt hàng
                      </button>
                    </div>
                  </ChatMessageBubble>
                );
              }

              // ── Text ────────────────────────────────────────────────────────
              if (it.type === "text") {
                const draftOrder = parseDraftOrder(it.text);
                if (draftOrder) {
                  const { details } = draftOrder;
                  const total = details.price * details.quantity;
                  return (
                    <ChatMessageBubble key={it.id} sender={it.sender}>
                      <div className="w-full max-w-sm rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                        <div className="mb-3 flex items-center gap-2 text-blue-700">
                          <span className="text-lg">🛒</span>
                          <span className="text-sm font-semibold">
                            Xác nhận đơn hàng
                          </span>
                        </div>
                        <div className="mb-3 space-y-1 text-sm text-gray-700">
                          <div className="font-medium">
                            {details.product_name}
                          </div>
                          {details.variant_info && (
                            <div className="text-xs text-gray-500">
                              {details.variant_info}
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Đơn giá:</span>
                            <span className="font-semibold text-red-600">
                              {formatVND(details.price)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>
                              Số lượng: <b>{details.quantity}</b>
                            </span>
                            <span className="font-semibold text-red-600">
                              {formatVND(total)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                          onClick={() => handleConfirmOrder(details, it.id)}
                        >
                          Xác nhận đặt hàng
                        </button>
                      </div>
                    </ChatMessageBubble>
                  );
                }
                return (
                  <ChatMessageBubble key={it.id} sender={it.sender}>
                    {it.text}
                  </ChatMessageBubble>
                );
              }

              // ── Image ──────────────────────────────────────────────────────
              if (it.type === "image") {
                return (
                  <ImagePreviewBubble
                    key={it.id}
                    sender={it.sender}
                    src={it.src}
                    pending={!!it.pending}
                    onRemove={() => {
                      if (it.pending) {
                        setItems((prev) => prev.filter((x) => x.id !== it.id));
                        setPendingImageId(null);
                        setPendingImageSrc(null);
                      }
                    }}
                  />
                );
              }

              // ── Product list ───────────────────────────────────────────────
              if (it.type === "products") {
                return (
                  <ProductResultBubble key={it.id} products={it.products} />
                );
              }

              return null;
            })}

            {/* Typing indicator */}
            {isLoading && (
              <div className="message bot">
                <div className="typing-indicator">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form className="chat-input-form" onSubmit={handleSendText}>
            <input
              className="chat-input-text"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập câu hỏi của bạn…"
              disabled={isLoading}
            />
            <div className="chat-input-controls">
              <VoiceInput
                onTranscript={handleVoiceTranscript}
                disabled={isLoading}
              />
              <input
                id="chat-image-input"
                type="file"
                accept="image/*"
                className="chat-file-input"
                onChange={handleFileInput}
                aria-label="Upload image"
              />
              <label
                htmlFor="chat-image-input"
                className="image-upload-btn"
                title="Upload image"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden
                >
                  <path
                    d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M7 10l5-5 5 5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 5v10"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </label>
              <button type="submit" className="send-btn" disabled={isLoading}>
                Gửi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
