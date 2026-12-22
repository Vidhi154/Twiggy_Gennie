import { useEffect, useRef } from "react";
import {
  AlertCircle,
  Bot,
  Send,
} from "lucide-react";

import OrderConfirmation from "../orders/OrderConfirmation";

const QUICK_PROMPTS = [
  "Find spicy vegetarian food under ₹500",
  "Show me highly rated restaurants",
  "Find something healthy for dinner",
  "Show my cart",
];

export default function ChatPanel({
  messages,
  message,
  setMessage,
  loading,
  error,
  confirmationId,
  orderPreview,
  placedOrder,
  onSend,
  onConfirmOrder,
  onRefreshPreview,
  onCancelPreview,
  trackedOrder,
trackingLoading,
trackingError,
onTrackOrder,
onRefreshTracking,
}) {
  const messagesRef = useRef(null);

  useEffect(() => {
    const messagesElement = messagesRef.current;

    if (messagesElement) {
      messagesElement.scrollTo({
        top: messagesElement.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, loading]);

  return (
    <section className="chat-section">
      <div
        className="messages-area"
        ref={messagesRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Chat messages"
      >
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`message-row ${msg.role}`}
          >
            {msg.role === "assistant" && (
              <div className="message-avatar">
                <Bot size={19} />
              </div>
            )}

            <div
              className={`message-bubble ${msg.role}`}
            >
              <div className="message-author">
                {msg.role === "assistant" ? "Genie" : "You"}
              </div>

              <div className="message-content">
                {msg.content}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="message-row assistant">
            <div className="message-avatar">
              <Bot size={19} />
            </div>

            <div className="message-bubble assistant typing">
              <span />
              <span />
              <span />
              Genie is thinking...
            </div>
          </div>
        )}

      </div>

      {messages.length <= 1 && (
        <div className="quick-prompts">
          <div className="quick-label">TRY ASKING</div>

          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => onSend(prompt)}
              disabled={loading}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="inline-error">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <OrderConfirmation
        confirmationId={confirmationId}
        orderPreview={orderPreview}
        placedOrder={placedOrder}
        loading={loading}
        onConfirm={onConfirmOrder}
        onRefreshPreview={onRefreshPreview}
        onCancel={onCancelPreview}
        trackedOrder={trackedOrder}
  trackingLoading={trackingLoading}
  trackingError={trackingError}
  onTrack={onTrackOrder}
  onRefreshTracking={onRefreshTracking}
      />

      

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <input
          aria-label="Message Genie"
          value={message}
          onChange={(event) =>
            setMessage(event.target.value)
          }
          placeholder="Ask Genie what you're craving..."
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading || !message.trim()}
          aria-label="Send message"
        >
          <Send size={19} />
        </button>
      </form>

      <div className="composer-note">
        Genie checks your saved dietary preferences and
        allergens before recommending food.
      </div>
    </section>
  );
}