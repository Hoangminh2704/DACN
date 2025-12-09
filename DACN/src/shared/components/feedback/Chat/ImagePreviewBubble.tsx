import React from "react";
import ChatMessageBubble from "./ChatMessageBubble";
import type { Sender } from "./ChatMessageBubble";

const ImagePreviewBubble: React.FC<{ sender: Sender; src: string; alt?: string; pending?: boolean; onRemove?: () => void }> = ({ sender, src, alt, pending, onRemove }) => {
    return (
        <ChatMessageBubble sender={sender}>
            <div className="image-preview" role="img" aria-label={alt || "uploaded image"}>
                <img src={src} alt={alt || "uploaded"} />
                {pending && (
                    <button className="preview-remove" aria-label="Remove image" onClick={onRemove}>×</button>
                )}
            </div>
        </ChatMessageBubble>
    );
};

export default ImagePreviewBubble;
