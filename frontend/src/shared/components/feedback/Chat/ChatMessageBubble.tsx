import React from "react";

export type Sender = "user" | "bot";

const ChatMessageBubble: React.FC<{ sender: Sender; children: React.ReactNode }> = ({ sender, children }) => {
    return (
        <div className={`message ${sender}`}>
            {children}
        </div>
    );
};

export default ChatMessageBubble;
