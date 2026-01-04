import React, { useEffect } from "react";
import "regenerator-runtime/runtime";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";
import "./VoiceInput.css";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

const VoiceInput: React.FC<VoiceInputProps> = ({
  onTranscript,
  disabled = false,
}) => {
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition();

  // Khi có transcript mới, gửi về parent
  useEffect(() => {
    if (transcript) {
      onTranscript(transcript);
    }
  }, [transcript, onTranscript]);

  // Kiểm tra browser có hỗ trợ không
  if (!browserSupportsSpeechRecognition) {
    return (
      <button
        type="button"
        className="voice-input-btn voice-input-unsupported"
        title="Trình duyệt không hỗ trợ nhận diện giọng nói"
        disabled
      >
        <MicOffIcon />
      </button>
    );
  }

  const handleToggleListening = async () => {
    if (disabled) return;

    if (listening) {
      SpeechRecognition.stopListening();
    } else {
      resetTranscript();
      try {
        await SpeechRecognition.startListening({
          continuous: true,
          language: "vi-VN", // Tiếng Việt
        });
      } catch (error) {
        console.error("Microphone access denied:", error);
        alert(
          "Không thể truy cập microphone. Vui lòng cho phép quyền truy cập microphone trong trình duyệt."
        );
      }
    }
  };

  return (
    <button
      type="button"
      className={`voice-input-btn ${listening ? "listening" : ""}`}
      onClick={handleToggleListening}
      disabled={disabled}
      title={listening ? "Nhấn để dừng" : "Nhấn để nói"}
    >
      {listening ? <MicActiveIcon /> : <MicIcon />}
      {listening && <span className="voice-pulse"></span>}
    </button>
  );
};

// Mic Icon (không active)
const MicIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

// Mic Icon (đang active/listening)
const MicActiveIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

// Mic Off Icon (không hỗ trợ)
const MicOffIcon: React.FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="2" x2="22" y1="2" y2="22" />
    <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
    <path d="M5 10v2a7 7 0 0 0 12 5" />
    <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
    <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

export default VoiceInput;
