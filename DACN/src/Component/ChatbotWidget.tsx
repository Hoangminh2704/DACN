import React, { useState, type FormEvent, useRef, useEffect } from "react";
import "./ChatbotWidget.css"; // Chúng ta sẽ tạo file CSS này ở bước 2

// Định nghĩa kiểu dữ liệu cho tin nhắn
interface Message {
  id: number;
  text: string;
  sender: "user" | "bot";
}

// URL của API Backend
const API_URL = "http://127.0.0.1:8000/ask";

export const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false); // Trạng thái đóng/mở
  const [messages, setMessages] = useState<Message[]>([]); // Danh sách tin nhắn
  const [inputValue, setInputValue] = useState(""); // Nội dung ô input
  const [isLoading, setIsLoading] = useState(false); // Trạng thái bot đang "nghĩ"

  const messagesEndRef = useRef<HTMLDivElement>(null); // Để tự động cuộn xuống

  // Hàm tự động cuộn xuống tin nhắn mới nhất
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  // Hàm xử lý khi người dùng gửi tin nhắn
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now(),
      text: inputValue,
      sender: "user",
    };

    // Thêm tin nhắn của người dùng vào danh sách
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setInputValue("");
    setIsLoading(true);

    try {
      // Gọi API Backend (FastAPI)
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: userMessage.text }),
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await response.json();

      // Tạo tin nhắn trả lời của bot
      const botMessage: Message = {
        id: Date.now() + 1,
        text: data.answer || "Xin lỗi, tôi không thể trả lời câu hỏi này.",
        sender: "bot",
      };

      // Thêm tin nhắn của bot vào danh sách
      setMessages((prevMessages) => [...prevMessages, botMessage]);
    } catch (error) {
      console.error("Error fetching chatbot response:", error);
      const errorMessage: Message = {
        id: Date.now() + 1,
        text: "Oops! Có lỗi xảy ra, vui lòng thử lại.",
        sender: "bot",
      };
      setMessages((prevMessages) => [...prevMessages, errorMessage]);
    } finally {
      setIsLoading(false); // Bot đã trả lời xong
    }
  };

  // Hàm đóng/mở cửa sổ chat
  const toggleChat = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      // Chào mừng khi mở chat
      setMessages([
        { id: 1, text: "Chào bạn! Tôi có thể giúp gì cho bạn?", sender: "bot" },
      ]);
    }
  };

  return (
    <div className="chatbot-widget">
      {/* Nút bong bóng chat */}
      {!isOpen && (
        <button className="chat-bubble" onClick={toggleChat}>
          {/* Bạn có thể thay bằng icon robot */}
          💬
        </button>
      )}

      {/* Cửa sổ chat */}
      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <span>CSKH AI</span>
            <button className="close-btn" onClick={toggleChat}>
              ×
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.sender}`}>
                {msg.text}
              </div>
            ))}
            {isLoading && (
              <div className="message bot">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            {/* Div trống để tự động cuộn */}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              disabled={isLoading}
            />
            <button type="submit" disabled={isLoading}>
              Gửi
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
