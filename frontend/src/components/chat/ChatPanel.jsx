import { useEffect, useRef } from "react";
import {
  AlertCircle,
  Bot,
  Send,
} from "lucide-react";
import { Fragment } from "react";

import OrderConfirmation from "../orders/OrderConfirmation";

const QUICK_PROMPTS = [
  "Find spicy vegetarian food under ₹500",
  "Show me highly rated restaurants",
  "Find something healthy for dinner",
  "Show my cart",
];

function renderInlineMarkdown(text, keyPrefix) {
  return text.split(/(\*\*.+?\*\*)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${keyPrefix}-${index}`}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    return part;
  });
}

function renderMessageContent(content) {
  const lines = content.split(/\r?\n/);
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    if (!lines[index].trim()) {
      index += 1;
      continue;
    }

    if (/^\s*[*-]\s+/.test(lines[index])) {
      const items = [];

      while (
        index < lines.length &&
        /^\s*[*-]\s+/.test(lines[index])
      ) {
        const item = lines[index].replace(/^\s*[*-]\s+/, "");
        items.push(item);
        index += 1;
      }

      blocks.push(
        <ul key={`list-${blocks.length}`}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>
              {renderInlineMarkdown(item, `list-${blocks.length}-${itemIndex}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    const paragraphLines = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^\s*[*-]\s+/.test(lines[index])
    ) {
      paragraphLines.push(lines[index]);
      index += 1;
    }

    blocks.push(
      <p key={`paragraph-${blocks.length}`}>
        {paragraphLines.map((line, lineIndex) => (
          <Fragment key={lineIndex}>
            {renderInlineMarkdown(line, `paragraph-${blocks.length}-${lineIndex}`)}
            {lineIndex < paragraphLines.length - 1 && <br />}
          </Fragment>
        ))}
      </p>
    );
  }

  return blocks;
}

export default function ChatPanel({
  messages,
  message,
  setMessage,
  loading,
  error,
  confirmationId,
  orderPreview,
  onSend,
  onConfirmOrder,
  onRefreshPreview,
  onCancelPreview,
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
                {renderMessageContent(msg.content)}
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

      {confirmationId && (
        <OrderConfirmation
          confirmationId={confirmationId}
          orderPreview={orderPreview}
          loading={loading}
          onConfirm={onConfirmOrder}
          onRefreshPreview={onRefreshPreview}
          onCancel={onCancelPreview}
        />
      )}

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