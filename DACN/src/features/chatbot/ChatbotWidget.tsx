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
import { AuthService } from "@shared/services/authService";

type ChatItem =
  | { id: number; sender: "user" | "bot"; type: "text"; text: string }
  | {
      id: number;
      sender: "user" | "bot";
      type: "image";
      src: string;
      pending?: boolean;
    }
  | { id: number; sender: "bot"; type: "products"; products: Product[] };

type ApiProduct = {
  id: number | string;
  name?: string | null;
  price?: number | null;
  imageUrl?: string | null;
  score?: number | null;
};

const normalizeProduct = (p: ApiProduct): Product => ({
  id: p.id,
  name: p.name ?? "Sản phẩm",
  price: typeof p.price === "number" ? p.price : 0,
  imageUrl: p.imageUrl ?? undefined,
  score: p.score ?? undefined,
});

const API_BASE = "";

export const ChatbotWidget: React.FC = () => {
  const { store } = useStore(); // Get store context
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<ChatItem[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, setPendingImageId] = useState<number | null>(null);
  const [pendingImageSrc, setPendingImageSrc] = useState<string | null>(null);
  const [userId, setUserId] = useState(
    () => AuthService.getCurrentUser()?.id ?? "guest",
  );

  const lastUserIdRef = useRef<string | null>(null);
  const lastSessionKeyRef = useRef<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const getSessionKey = useCallback(
    (storeId?: string | null, currentUserId?: string | null) =>
      `chat_session:${currentUserId ?? "guest"}:${storeId ?? "unknown"}`,
    [],
  );

  const clearUserSessions = useCallback((targetUserId: string) => {
    const prefix = `chat_session:${targetUserId}:`;
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        localStorage.removeItem(key);
      }
    }
  }, []);

  // Voice input handler - moved outside of JSX
  const handleVoiceTranscript = useCallback((text: string) => {
    setInputValue(text);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [items]);

  useEffect(() => {
    const syncUser = () => {
      setUserId(AuthService.getCurrentUser()?.id ?? "guest");
    };

    syncUser();
    window.addEventListener("auth:login", syncUser);
    window.addEventListener("auth:logout", syncUser);

    return () => {
      window.removeEventListener("auth:login", syncUser);
      window.removeEventListener("auth:logout", syncUser);
    };
  }, []);

  useEffect(() => {
    const previousUserId = lastUserIdRef.current;
    if (previousUserId && previousUserId !== userId) {
      clearUserSessions(previousUserId);
    }
    lastUserIdRef.current = userId;
  }, [clearUserSessions, userId]);

  useEffect(() => {
    const sessionKey = getSessionKey(store?.id, userId);
    lastSessionKeyRef.current = sessionKey;

    const stored = localStorage.getItem(sessionKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as { items?: ChatItem[] };
        setItems(parsed.items ?? []);
      } catch {
        setItems([]);
      }
    } else {
      setItems([]);
    }

    setPendingImageId(null);
    setPendingImageSrc(null);
  }, [getSessionKey, store?.id, userId]);

  useEffect(() => {
    const sessionKey = getSessionKey(store?.id, userId);
    const sanitizedItems = items.filter(
      (item) => !(item.type === "image" && item.pending),
    );

    if (sanitizedItems.length === 0) {
      localStorage.removeItem(sessionKey);
      return;
    }

    localStorage.setItem(
      sessionKey,
      JSON.stringify({
        items: sanitizedItems,
        updatedAt: Date.now(),
      }),
    );
  }, [getSessionKey, items, store?.id, userId]);

  const handleSendText = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() && !pendingImageSrc) return;
    if (isLoading) return;

    const id = Date.now();
    const text = inputValue.trim();
    if (text)
      setItems((prev) => [...prev, { id, sender: "user", type: "text", text }]);
    setInputValue("");

    setIsLoading(true);
    try {
      if (pendingImageSrc) {
        setItems((prev) =>
          prev.map((it) =>
            it.type === "image" && it.pending ? { ...it, pending: false } : it,
          ),
        );

        const imgUrl = API_BASE
          ? `${API_BASE}/image-search`
          : "http://127.0.0.1:8000/image-search";
        const resp = await fetch(imgUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: pendingImageSrc,
            query: text,
            storeId: store?.id, // Pass store ID for filtering products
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
                body?.error ||
                "Sorry, I couldn't understand the image. Try another one!",
            },
          ]);
        } else {
          const j = await resp.json();
          const results = ((j?.results ?? []) as ApiProduct[]).map(
            normalizeProduct,
          );
          if (!results || results.length === 0) {
            const message =
              j?.warning ||
              "Không tìm thấy sản phẩm phù hợp từ ảnh. Hãy thử ảnh khác hoặc nhập mô tả rõ hơn.";
            setItems((prev) => [
              ...prev,
              {
                id: Date.now() + 2,
                sender: "bot",
                type: "text",
                text: message,
              },
            ]);
          } else {
            setItems((prev) => [
              ...prev,
              {
                id: Date.now() + 2,
                sender: "bot",
                type: "products",
                products: results,
              },
            ]);
          }
        }

        setPendingImageId(null);
        setPendingImageSrc(null);
      } else {
        const askUrl = API_BASE
          ? `${API_BASE}/ask-multi-agent`
          : "http://127.0.0.1:8000/ask-multi-agent";
        const resp = await fetch(askUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: text,
            storeId: store?.id, // Pass store ID to chatbot
          }),
        });
        if (!resp.ok) throw new Error("Chat backend error");
        const data = await resp.json();
        const answer =
          data.answer ||
          data?.message ||
          "Xin lỗi, tôi không thể trả lời câu hỏi này.";
        const productResults = ((data?.products ?? []) as ApiProduct[]).map(
          normalizeProduct,
        );

        setItems((prev) => {
          const nextItems: ChatItem[] = [
            ...prev,
            { id: Date.now() + 1, sender: "bot", type: "text", text: answer },
          ];
          if (productResults.length > 0) {
            nextItems.push({
              id: Date.now() + 2,
              sender: "bot",
              type: "products",
              products: productResults,
            });
          }
          return nextItems;
        });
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

  const toggleChat = () => {
    setIsOpen((v) => !v);
    if (!isOpen)
      setItems([
        {
          id: 1,
          sender: "bot",
          type: "text",
          text: "Chào bạn! Tôi có thể giúp gì cho bạn?",
        },
      ]);
  };

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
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

  return (
    <div className="chatbot-widget">
      {!isOpen && (
        <button className="chat-bubble" onClick={toggleChat}>
          💬
        </button>
      )}

      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <span>CSKH AI</span>
            <button className="close-btn" onClick={toggleChat}>
              ×
            </button>
          </div>

          <div className="chat-messages">
            {items.map((it) => {
              if (it.type === "text")
                return (
                  <ChatMessageBubble key={it.id} sender={it.sender}>
                    {it.text}
                  </ChatMessageBubble>
                );
              if (it.type === "image")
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
              if (it.type === "products")
                return (
                  <ProductResultBubble key={it.id} products={it.products} />
                );
              return null;
            })}

            {isLoading && (
              <div className="message bot">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-form" onSubmit={handleSendText}>
            <input
              className="chat-input-text"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              disabled={isLoading}
            />
            <div className="chat-input-controls">
              {/* Voice Input Button */}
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
