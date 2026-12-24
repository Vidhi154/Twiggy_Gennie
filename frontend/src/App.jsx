
// import { useEffect, useRef, useState } from "react";
// import axios from "axios";
// import {
//   Bot, Send, ShoppingBag, Utensils, MessageCircle,
//   CheckCircle2, AlertCircle, Plus, Minus, Trash2,
//   Sparkles, RefreshCw, ShieldCheck, ChefHat, LogOut
// } from "lucide-react";
// import "./App.css";

// const API =
//   import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// // Extract JSON returned by an MCP tool.
// function parseToolPayload(result) {
//   if (!result) return {};

//   let value = result;

//   if (typeof value === "string") {
//     try {
//       return JSON.parse(value);
//     } catch {
//       return { message: value };
//     }
//   }

//   if (Array.isArray(value.content)) {
//     for (const item of value.content) {
//       const text = typeof item === "string" ? item : item?.text;

//       if (typeof text === "string") {
//         try {
//           return JSON.parse(text);
//         } catch {
//           continue;
//         }
//       }
//     }
//   }

//   return value;
// }
// function App() {
//   const [token, setToken] = useState("");
//   const [connected, setConnected] = useState(false);
//   const [profile, setProfile] = useState(null);

//   const [messages, setMessages] = useState([
//     {
//       role: "assistant",
//       content:
//         "Hey! I'm Genie, your personal food assistant. 🍜\n\nTell me what you're craving today. I'll find delicious options while respecting your food preferences and allergies."
//     }
//   ]);

//   const [message, setMessage] = useState("");
//   const [cart, setCart] = useState(null);
//   const [toolCalls, setToolCalls] = useState([]);

//   const [loading, setLoading] = useState(false);
//   const [cartLoading, setCartLoading] = useState(false);

//   const [confirmationId, setConfirmationId] = useState(null);
//   const [placedOrder, setPlacedOrder] = useState(null);

//   const [activeTab, setActiveTab] = useState("chat");
//   const [error, setError] = useState("");

//   const bottomRef = useRef(null);

//   const api = axios.create({
//     baseURL: API,
//     headers: {
//       Authorization: `Bearer ${token}`
//     }
//   });

//   // Authentication
//   const connect = async () => {
//     if (!token.trim()) {
//       setError("Please enter your API token.");
//       return;
//     }

//     try {
//       setError("");

//       const response = await axios.get(
//         `${API}/api/profile/me`,
//         {
//           headers: {
//             Authorization: `Bearer ${token.trim()}`
//           }
//         }
//       );

//       const cleanToken = token.trim();

//       setToken(cleanToken);
//       setProfile(response.data);
//       setConnected(true);

//       await loadCart(cleanToken);

//     } catch (err) {
//       setError(
//         err.response?.data?.detail ||
//         "Authentication failed. Check your API token."
//       );
//     }
//   };

//   // Load cart
//   const loadCart = async (authToken = token) => {
//     if (!authToken) return;

//     setCartLoading(true);

//     try {
//       const response = await axios.get(
//         `${API}/api/cart`,
//         {
//           headers: {
//             Authorization: `Bearer ${authToken}`
//           }
//         }
//       );

//       setCart(response.data);

//     } catch (err) {
//       console.error("Cart loading failed:", err);

//     } finally {
//       setCartLoading(false);
//     }
//   };

//   // Send message to Genie
//   const sendMessage = async (
//     text = message,
//     approvedId = null
//   ) => {
//     const prompt = text.trim();

//     if (!prompt || loading || !connected) return;

//     const previousMessages = messages;

//     setMessages(prev => [
//       ...prev,
//       {
//         role: "user",
//         content: prompt
//       }
//     ]);

//     setMessage("");
//     setLoading(true);
//     setError("");

//     try {
//       const response = await api.post("/api/chat", {
//         message: prompt,

//         history: previousMessages.map(item => ({
//           role:
//             item.role === "assistant"
//               ? "model"
//               : "user",
//           content: item.content
//         })),

//         ...(approvedId
//           ? {
//               approved_confirmation_id: approvedId
//             }
//           : {})
//       });

//       const data = response.data;
//       const calls = data.tool_calls || [];

//       // Display Genie response
//       setMessages(prev => [
//         ...prev,
//         {
//           role: "assistant",
//           content:
//             data.reply ||
//             "I have processed your request."
//         }
//       ]);

//       // Display MCP activity
//       setToolCalls(prev =>
//         [...calls, ...prev].slice(0, 20)
//       );

//       // Process successful tool calls
//       for (const call of calls) {
//         if (call.status !== "success") continue;

//         // New checkout preview
//         if (call.tool === "preview_order") {
//           const payload = parseToolPayload(call.result);

//           if (payload.confirmation_id) {
//             setConfirmationId(
//               payload.confirmation_id
//             );

//             // Reset previous order success.
//             setPlacedOrder(null);
//           }
//         }

//         // Successful order placement
//         if (call.tool === "place_order") {
//           const payload = parseToolPayload(call.result);

//           setPlacedOrder({
//             id:
//               payload.order_id ??
//               payload.id ??
//               null,

//             restaurant:
//               payload.restaurant ??
//               null,

//             total:
//               payload.total ??
//               payload.total_amount ??
//               null,

//             status:
//               payload.status ??
//               "PLACED"
//           });

//           // Remove old checkout confirmation.
//           setConfirmationId(null);
//         }
//       }

//       await loadCart();

//     } catch (err) {
//       const detail =
//         err.response?.data?.detail ||
//         err.message;

//       setError(detail);

//       setMessages(prev => [
//         ...prev,
//         {
//           role: "assistant",
//           content:
//             "Sorry, something went wrong. Please try again."
//         }
//       ]);

//     } finally {
//       setLoading(false);
//     }
//   };

//   // Explicit user confirmation
//   const confirmOrder = () => {
//     if (!confirmationId || loading) return;

//     const id = confirmationId;

//     sendMessage(
//       "I explicitly confirm the exact order preview. Please place this order now.",
//       id
//     );
//   };

//   // Update quantity
//   const updateQuantity = async (dishId, quantity) => {
//     try {
//       if (quantity <= 0) {
//         await api.delete(
//           `/api/cart/items/${dishId}`
//         );
//       } else {
//         await api.patch(
//           `/api/cart/items/${dishId}`,
//           { quantity }
//         );
//       }

//       await loadCart();

//     } catch (err) {
//       setError(
//         err.response?.data?.detail ||
//         "Could not update cart."
//       );
//     }
//   };

//   // Remove item
//   const removeItem = async dishId => {
//     try {
//       await api.delete(
//         `/api/cart/items/${dishId}`
//       );

//       await loadCart();

//     } catch {
//       setError("Could not remove this item.");
//     }
//   };

//   // Cart data
//   const getItems = () => {
//     if (Array.isArray(cart)) return cart;

//     return (
//       cart?.items ||
//       cart?.cart?.items ||
//       []
//     );
//   };

//   const items = getItems();

//   const total =
//     cart?.total_amount ??
//     cart?.total ??
//     items.reduce(
//       (sum, item) =>
//         sum +
//         Number(
//           item.price ||
//           item.unit_price ||
//           item.dish?.price ||
//           0
//         ) *
//         Number(item.quantity || 1),
//       0
//     );

//   useEffect(() => {
//     bottomRef.current?.scrollIntoView({
//       behavior: "smooth"
//     });
//   }, [messages, loading]);

//   const quickPrompts = [
//     "Find spicy vegetarian food under ₹500",
//     "Show me highly rated restaurants",
//     "Find something healthy for dinner",
//     "Show my cart"
//   ];

//   // Login screen
//   if (!connected) {
//     return (
//       <div className="login-screen">
//         <div className="login-card">

//           <div className="brand-mark">
//             <Utensils size={27} />
//           </div>

//           <div className="eyebrow">
//             YOUR AI FOOD COMPANION
//           </div>

//           <h1>
//             Meet <span>Genie.</span>
//           </h1>

//           <p>
//             Discover food you'll love.
//             Order smarter with your personal AI assistant.
//           </p>

//           <label className="field-label">
//             Your API access token
//           </label>

//           <input
//             className="token-input"
//             type="password"
//             value={token}
//             onChange={e =>
//               setToken(e.target.value)
//             }
//             placeholder="Paste your bearer token"
//             onKeyDown={e =>
//               e.key === "Enter" && connect()
//             }
//           />

//           {error && (
//             <p className="error-text">{error}</p>
//           )}

//           <button
//             className="primary-button full-button"
//             onClick={connect}
//           >
//             Connect to Genie
//             <Sparkles size={17} />
//           </button>

//           <div className="secure-note">
//             <ShieldCheck size={15} />
//             Token is used for API requests in this session.
//           </div>

//         </div>
//       </div>
//     );
//   }

//   // Main application
//   return (
//     <div className="app-shell">

//       {/* LEFT SIDEBAR */}
//       <aside className="sidebar">

//         <div className="brand">
//           <div className="brand-mark">
//             <Utensils size={22} />
//           </div>

//           <span>
//             twiggy<span className="brand-dot">.</span>
//           </span>
//         </div>

//         <div className="nav-label">
//           WORKSPACE
//         </div>

//         <button
//           className={`nav-item ${
//             activeTab === "chat" ? "active" : ""
//           }`}
//           onClick={() => setActiveTab("chat")}
//         >
//           <MessageCircle size={18} />
//           Genie chat
//         </button>

//         <button
//           className={`nav-item ${
//             activeTab === "cart" ? "active" : ""
//           }`}
//           onClick={() => setActiveTab("cart")}
//         >
//           <ShoppingBag size={18} />
//           My cart

//           {items.length > 0 && (
//             <span className="nav-count">
//               {items.length}
//             </span>
//           )}
//         </button>

//         <div className="sidebar-bottom">

//           <div className="profile-card">
//             <div className="avatar">G</div>

//             <div className="profile-info">
//               <strong>My profile</strong>
//               <span>
//                 {profile?.city || "Your location"}
//               </span>
//             </div>

//             <button
//               className="icon-button"
//               title="Disconnect"
//               onClick={() => {
//                 setConnected(false);
//                 setToken("");
//                 setProfile(null);
//                 setCart(null);
//                 setConfirmationId(null);
//                 setPlacedOrder(null);
//               }}
//             >
//               <LogOut size={16} />
//             </button>
//           </div>

//           <div className="security-tag">
//             <ShieldCheck size={14} />
//             Dietary guardrails enabled
//           </div>

//         </div>
//       </aside>

//       {/* MAIN CONTENT */}
//       <main className="main-area">

//         <header className="topbar">

//           <div>
//             <div className="topbar-title">
//               {activeTab === "chat"
//                 ? "Genie assistant"
//                 : "Your shopping cart"}
//             </div>

//             <div className="topbar-subtitle">
//               <span className="online-dot" />
//               Connected to Twiggy API
//             </div>
//           </div>

//           <button
//             className="cart-top-button"
//             onClick={() => setActiveTab("cart")}
//           >
//             <ShoppingBag size={18} />
//             Cart
//             <span>{items.length}</span>
//           </button>

//         </header>

//         {/* CHAT */}
//         {activeTab === "chat" ? (

//           <section className="chat-section">

//             <div className="welcome-banner">

//               <div className="welcome-icon">
//                 <Sparkles size={21} />
//               </div>

//               <div>
//                 <div className="welcome-title">
//                   Good food starts with a conversation.
//                 </div>

//                 <div className="welcome-subtitle">
//                   Tell Genie what you want. Let the magic happen.
//                 </div>
//               </div>

//             </div>

//             <div className="messages-area">

//               {messages.map((msg, index) => (

//                 <div
//                   key={index}
//                   className={`message-row ${msg.role}`}
//                 >

//                   {msg.role === "assistant" && (
//                     <div className="message-avatar">
//                       <Bot size={19} />
//                     </div>
//                   )}

//                   <div
//                     className={`message-bubble ${msg.role}`}
//                   >
//                     <div className="message-author">
//                       {msg.role === "assistant"
//                         ? "Genie"
//                         : "You"}
//                     </div>

//                     <div className="message-content">
//                       {msg.content}
//                     </div>
//                   </div>

//                 </div>

//               ))}

//               {loading && (
//                 <div className="message-row assistant">

//                   <div className="message-avatar">
//                     <Bot size={19} />
//                   </div>

//                   <div className="message-bubble assistant typing">
//                     <span />
//                     <span />
//                     <span />
//                     Genie is thinking
//                   </div>

//                 </div>
//               )}

//               <div ref={bottomRef} />

//             </div>

//             {messages.length <= 1 && (
//               <div className="quick-prompts">

//                 <div className="quick-label">
//                   TRY ASKING
//                 </div>

//                 {quickPrompts.map(prompt => (
//                   <button
//                     key={prompt}
//                     onClick={() => sendMessage(prompt)}
//                   >
//                     {prompt}
//                   </button>
//                 ))}

//               </div>
//             )}

//             {error && (
//               <div className="inline-error">
//                 <AlertCircle size={16} />
//                 {error}
//               </div>
//             )}

//             {/* CHECKOUT CONFIRMATION */}
//             {confirmationId && !placedOrder && (
//               <div className="confirmation-box">

//                 <div>
//                   <AlertCircle size={20} />
//                   <strong>Order preview ready</strong>
//                 </div>

//                 <p>
//                   Review the order details above.
//                   Confirm only if you want to place this order.
//                 </p>

//                 <button
//                   className="primary-button"
//                   onClick={confirmOrder}
//                   disabled={loading}
//                 >
//                   {loading
//                     ? "Processing..."
//                     : "Confirm and place order"}
//                 </button>

//               </div>
//             )}

//             {/* ORDER SUCCESS */}
//             {placedOrder && (
//               <div className="confirmation-box">

//                 <div>
//                   <CheckCircle2 size={20} />
//                   <strong>
//                     Order placed successfully!
//                   </strong>
//                 </div>

//                 {placedOrder.id && (
//                   <p>
//                     Order ID: #{placedOrder.id}
//                   </p>
//                 )}

//                 {placedOrder.restaurant && (
//                   <p>
//                     Restaurant: {placedOrder.restaurant}
//                   </p>
//                 )}

//                 {placedOrder.total !== null && (
//                   <p>
//                     Total: ₹
//                     {Number(placedOrder.total).toFixed(2)}
//                   </p>
//                 )}

//                 <p>
//                   Status: <strong>{placedOrder.status}</strong>
//                 </p>

//                 <button
//                   className="primary-button"
//                   disabled={loading}
//                   onClick={() =>
//                     sendMessage("Track my latest order.")
//                   }
//                 >
//                   Track my order
//                 </button>

//               </div>
//             )}

//             {/* MESSAGE COMPOSER */}
//             <form
//               className="composer"
//               onSubmit={e => {
//                 e.preventDefault();
//                 sendMessage();
//               }}
//             >

//               <input
//                 value={message}
//                 onChange={e =>
//                   setMessage(e.target.value)
//                 }
//                 placeholder="Ask Genie what you're craving..."
//                 disabled={loading}
//               />

//               <button
//                 type="submit"
//                 disabled={
//                   loading || !message.trim()
//                 }
//                 aria-label="Send message"
//               >
//                 <Send size={19} />
//               </button>

//             </form>

//             <div className="composer-note">
//               Genie checks your saved dietary preferences
//               and allergens before recommending food.
//             </div>

//           </section>

//         ) : (

//           /* CART PAGE */
//           <section className="cart-page">

//             <div className="cart-page-heading">

//               <div>
//                 <h2>Your cart</h2>
//                 <p>
//                   Everything you're craving, in one place.
//                 </p>
//               </div>

//               <button
//                 className="secondary-button"
//                 onClick={() => loadCart()}
//               >
//                 <RefreshCw size={16} />
//                 Refresh
//               </button>

//             </div>

//             {cartLoading ? (

//               <p>Loading cart...</p>

//             ) : items.length === 0 ? (

//               <div className="empty-cart">
//                 <ShoppingBag size={38} />
//                 <h3>Your cart is waiting</h3>
//                 <p>
//                   Ask Genie to find something delicious.
//                 </p>

//                 <button
//                   className="primary-button"
//                   onClick={() => setActiveTab("chat")}
//                 >
//                   Explore food
//                 </button>
//               </div>

//             ) : (

//               <div className="cart-list">

//                 {items.map((item, index) => {

//                   const id =
//                     item.dish_id ||
//                     item.dish?.id;

//                   const name =
//                     item.dish_name ||
//                     item.name ||
//                     item.dish?.name ||
//                     `Dish ${id}`;

//                   const price = Number(
//                     item.price ||
//                     item.unit_price ||
//                     item.dish?.price ||
//                     0
//                   );

//                   return (
//                     <div
//                       className="cart-item"
//                       key={id || index}
//                     >

//                       <div className="food-icon">
//                         <ChefHat size={22} />
//                       </div>

//                       <div className="cart-item-info">
//                         <strong>{name}</strong>
//                         <span>
//                           ₹{price.toFixed(2)} each
//                         </span>
//                       </div>

//                       <div className="quantity-control">

//                         <button
//                           onClick={() =>
//                             updateQuantity(
//                               id,
//                               Number(item.quantity || 1) - 1
//                             )
//                           }
//                         >
//                           <Minus size={14} />
//                         </button>

//                         <span>
//                           {item.quantity || 1}
//                         </span>

//                         <button
//                           onClick={() =>
//                             updateQuantity(
//                               id,
//                               Number(item.quantity || 1) + 1
//                             )
//                           }
//                         >
//                           <Plus size={14} />
//                         </button>

//                       </div>

//                       <button
//                         className="remove-button"
//                         onClick={() => removeItem(id)}
//                       >
//                         <Trash2 size={16} />
//                       </button>

//                     </div>
//                   );
//                 })}

//                 <div className="cart-total">
//                   <span>Estimated total</span>
//                   <strong>
//                     ₹{Number(total).toFixed(2)}
//                   </strong>
//                 </div>

//                 <button
//                   className="primary-button full-button"
//                   onClick={() => {
//                     setActiveTab("chat");

//                     sendMessage(
//                       "Review my cart and prepare my checkout preview. Do not place the order yet."
//                     );
//                   }}
//                 >
//                   Proceed to checkout
//                   <ShoppingBag size={17} />
//                 </button>

//               </div>

//             )}

//           </section>

//         )}

//       </main>

//       {/* RIGHT PANEL */}
//       <aside className="right-panel">

//         <div className="panel-heading">

//           <div>
//             <span className="panel-kicker">
//               YOUR ORDER
//             </span>
//             <h3>Live cart</h3>
//           </div>

//           <ShoppingBag size={20} />

//         </div>

//         <div className="cart-summary">

//           <div className="summary-icon">
//             <ShoppingBag size={22} />
//           </div>

//           <div>
//             <strong>
//               {items.length}{" "}
//               {items.length === 1 ? "item" : "items"}
//             </strong>
//             <span>In your basket</span>
//           </div>

//         </div>

//         {items.length === 0 ? (

//           <div className="panel-empty">
//             <Utensils size={28} />
//             <p>Your cart is empty.</p>
//             <span>
//               Ask Genie to discover something delicious.
//             </span>
//           </div>

//         ) : (

//           items.map((item, index) => (

//             <div
//               className="mini-cart-item"
//               key={item.dish_id || index}
//             >

//               <div className="mini-food-icon">
//                 <ChefHat size={17} />
//               </div>

//               <div>
//                 <strong>
//                   {item.dish_name ||
//                     item.name ||
//                     item.dish?.name ||
//                     "Food item"}
//                 </strong>
//                 <span>
//                   Qty {item.quantity || 1}
//                 </span>
//               </div>

//               <b>
//                 ₹
//                 {(
//                   Number(
//                     item.price ||
//                     item.unit_price ||
//                     item.dish?.price ||
//                     0
//                   ) *
//                   Number(item.quantity || 1)
//                 ).toFixed(0)}
//               </b>

//             </div>

//           ))

//         )}

//         {items.length > 0 && (
//           <div className="mini-total">
//             <span>Total</span>
//             <strong>
//               ₹{Number(total).toFixed(2)}
//             </strong>
//           </div>
//         )}

//         <div className="panel-divider" />

//         <div className="panel-heading tools-heading">

//           <div>
//             <span className="panel-kicker">
//               TRANSPARENCY
//             </span>
//             <h3>Tool activity</h3>
//           </div>

//           <span className="activity-live">
//             LIVE
//           </span>

//         </div>

//         {toolCalls.length === 0 ? (

//           <div className="panel-empty tool-empty">
//             <Sparkles size={24} />
//             <span>
//               Tool calls will appear here as Genie works.
//             </span>
//           </div>

//         ) : (

//           toolCalls.map((call, index) => (

//             <div
//               className="tool-row"
//               key={`${call.tool}-${index}`}
//             >

//               <div
//                 className={`tool-status ${
//                   call.status === "success"
//                     ? "success"
//                     : "failed"
//                 }`}
//               >
//                 {call.status === "success"
//                   ? <CheckCircle2 size={15} />
//                   : <AlertCircle size={15} />}
//               </div>

//               <div>
//                 <strong>{call.tool}</strong>
//                 <span>
//                   {call.status === "success"
//                     ? "Completed"
//                     : "Needs attention"}
//                 </span>
//               </div>

//             </div>

//           ))

//         )}

//         <div className="panel-footer">
//           <ShieldCheck size={15} />
//           Secure ordering with dietary checks
//         </div>

//       </aside>

//     </div>
//   );
// }

// export default App;
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import AuthPage from "./components/auth/Authpage";
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import RightPanel from "./components/layout/RightPanel";
import ChatPanel from "./components/chat/ChatPanel";
import CartPage from "./components/cart/CartPage";
import OrdersPage from "./components/orders/OrderPage";
import OrderStatusToast from "./components/orders/OrderStatusToast";
import {
  createApi,
  fetchProfile,
} from "./services/api";

import {
  getCartItems,
  getCartTotal,
  parseToolPayload,
} from "./utils/cart";

import "./App.css";

const INITIAL_MESSAGES = [
  {
    role: "assistant",
    content:
      "Hey! I'm Genie, your personal food assistant. 🍜\n\nTell me what you're craving today. I'll find delicious options while respecting your food preferences and allergies.",
  },
];

const TOKEN_STORAGE_KEY = "twiggy_access_token";
const CHAT_STORAGE_PREFIX = "twiggy_chat_history:";
const THEME_STORAGE_KEY = "twiggy_color_theme";
const COLOR_THEMES = ["light", "dark"];

function readStoredToken() {
  return (
    window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
    ""
  );
}

function readStoredTheme() {
  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return COLOR_THEMES.includes(storedTheme)
    ? storedTheme
    : COLOR_THEMES[0];
}

function readChatHistory(email) {
  if (!email) return INITIAL_MESSAGES;

  const key = `${CHAT_STORAGE_PREFIX}${email.toLowerCase()}`;

  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return INITIAL_MESSAGES;

    const history = JSON.parse(stored);
    if (!Array.isArray(history)) {
      throw new Error("Saved chat history is not a list.");
    }

    const validMessages = history.filter(
      (item) =>
        item &&
        ["assistant", "user"].includes(item.role) &&
        typeof item.content === "string"
    );

    return validMessages.length
      ? validMessages.slice(-200)
      : INITIAL_MESSAGES;
  } catch (err) {
    console.error("Could not restore chat history:", err);
    return INITIAL_MESSAGES;
  }
}

async function getCoordinates(address) {
  const url = new URL(
    "https://nominatim.openstreetmap.org/search"
  );

  url.search = new URLSearchParams({
    q: address,
    format: "json",
    limit: "1",
    countrycodes: "in",
  });

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not find this address.");
  }

  const results = await response.json();

  if (!results.length) {
    throw new Error(
      "Address not found. Please enter a more complete address."
    );
  }

  return {
    latitude: Number(results[0].lat),
    longitude: Number(results[0].lon),
  };
}

export default function App() {
  const [token, setToken] = useState(
    readStoredToken
  );
  const [colorTheme, setColorTheme] = useState(readStoredTheme);
  const [profile, setProfile] = useState(null);

  const [messages, setMessages] = useState(
    INITIAL_MESSAGES
  );

  const [message, setMessage] = useState("");
  const [cart, setCart] = useState(null);
  const [toolCalls, setToolCalls] = useState([]);

  const [loading, setLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [orderToast, setOrderToast] = useState(null);
  // const [placeOrder ]
  const [placedOrder, setPlacedOrder] = useState(null);
  const [confirmationId, setConfirmationId] =
    useState(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [profileUpdateLoading, setProfileUpdateLoading] =
    useState(false);
  const [profileUpdateMessage, setProfileUpdateMessage] =
    useState("");
  const [profileUpdateError, setProfileUpdateError] =
    useState("");

  const [orderPreview, setOrderPreview] = useState(null);
  const [activeTab, setActiveTab] = useState("chat");
  const [error, setError] = useState("");
  const [highValueApproved, setHighValueApproved] = useState(false);
  const orderPlacementInProgress = useRef(false);
  const orderStatuses = useRef(new Map());

  const api = useMemo(
    () => createApi(token),
    [token]
  );

  const items = useMemo(
    () => getCartItems(cart),
    [cart]
  );

  const total = useMemo(
    () => getCartTotal(cart, items),
    [cart, items]
  );

  useEffect(() => {
    document.documentElement.dataset.theme = colorTheme;
    window.localStorage.setItem(THEME_STORAGE_KEY, colorTheme);
  }, [colorTheme]);

  useEffect(() => {
    if (!profile?.email) return;

    try {
      window.localStorage.setItem(
        `${CHAT_STORAGE_PREFIX}${profile.email.toLowerCase()}`,
        JSON.stringify(messages.slice(-200))
      );
    } catch (err) {
      console.error("Could not save chat history:", err);
    }
  }, [messages, profile]);

  useEffect(() => {
    const savedToken = readStoredToken();

    if (!savedToken) return undefined;

    let active = true;

    async function restoreSession() {
      try {
        const userProfile = await fetchProfile(savedToken);

        if (!active) return;

        setProfile(userProfile);
        setDeliveryAddress(userProfile.address || "");
        setMessages(readChatHistory(userProfile.email));
        await loadCart(savedToken);
      } catch (err) {
        if (!active) return;

        console.error("Session restoration failed:", err);
        clearExpiredSession(
          err.response?.data?.detail
        );
      }
    }
    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      orderStatuses.current.clear();
      return undefined;
    }

    let active = true;
    let polling = false;

    async function checkOrderStatuses() {
      if (polling) return;
      polling = true;

      try {
        const response = await api.get("/api/orders");
        const data = response.data;
        const orders = Array.isArray(data) ? data : data?.orders;

        if (!Array.isArray(orders)) {
          throw new Error("The orders response was invalid.");
        }

        const nextStatuses = new Map();
        let changedOrder = null;

        for (const order of orders) {
          const orderId = order.order_id ?? order.id;
          if (orderId == null || typeof order.status !== "string") {
            continue;
          }

          const id = String(orderId);
          const previousStatus = orderStatuses.current.get(id);

          if (previousStatus && previousStatus !== order.status) {
            changedOrder = { id: orderId, status: order.status };
          }

          nextStatuses.set(id, order.status);
        }

        if (!active) return;

        orderStatuses.current = nextStatuses;
        if (changedOrder) setOrderToast(changedOrder);
      } catch (err) {
        console.error("Order status polling failed:", err);
      } finally {
        polling = false;
      }
    }

    checkOrderStatuses();
    const intervalId = window.setInterval(
      checkOrderStatuses,
      10000
    );

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [token, api]);

  async function handleUpdateDeliveryAddress(address) {
    const trimmedAddress = address.trim();
    if (!trimmedAddress) {
      setProfileUpdateError("Please enter your delivery address.");
      setProfileUpdateMessage("");
      return;
    }

    setProfileUpdateLoading(true);
    setProfileUpdateMessage("");
    setProfileUpdateError("");

    try {
      const coordinates = await getCoordinates(trimmedAddress);
      const response = await api.put("/api/profile/me", {
        address: trimmedAddress,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });

      setProfile((prev) => ({
        ...prev,
        ...response.data.profile,
      }));
      setDeliveryAddress(trimmedAddress);
      setProfileUpdateMessage("Delivery address and coordinates updated.");
    } catch (err) {
      console.error("Address update failed:", err);
      const detail = err.response?.data?.detail;
      setProfileUpdateError(
        (typeof detail === "string" && detail) ||
        err.message ||
        "Could not update delivery address."
      );
    } finally {
      setProfileUpdateLoading(false);
    }
  }

  async function handleAuthenticated(accessToken) {
    const cleanToken = accessToken.trim();

    try {
      const userProfile = await fetchProfile(cleanToken);

      window.localStorage.setItem(
        TOKEN_STORAGE_KEY,
        cleanToken
      );
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      setToken(cleanToken);
      setProfile(userProfile);
      setDeliveryAddress(userProfile.address || "");
      setMessages(readChatHistory(userProfile.email));
      setError("");

      await loadCart(cleanToken);
    } catch (err) {
      console.error("Authentication setup failed:", err);

      setError(
        err.response?.data?.detail ||
        "Could not load your profile. Please try again."
      );

      throw err;
    }
  }

  function toggleColorTheme() {
    setColorTheme((currentTheme) => {
      return currentTheme === "light" ? "dark" : "light";
    });
  }

  async function loadCart(authToken = token) {
    if (!authToken) return;

    setCartLoading(true);

    try {
      const response = await createApi(authToken).get(
        "/api/cart"
      );

      setCart(response.data);
    } catch (err) {
      console.error("Cart loading failed:", err);
      if (err.response?.status === 401) {
        clearExpiredSession(
          err.response?.data?.detail
        );
      } else {
        setError(
          err.response?.data?.detail ||
          "Could not load your cart. Please try again."
        );
      }
    } finally {
      setCartLoading(false);
    }
  }

  function clearExpiredSession(detail) {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setProfile(null);
    setCart(null);
    setOrderToast(null);
    orderStatuses.current.clear();
    setConfirmationId(null);
    setOrderPreview(null);
    setError(
      detail || "Your session expired. Please sign in again."
    );
  }

  async function sendMessage(
    text = message,
    approvedId = null
  ) {
    const prompt = text.trim();

    if (!prompt || loading || !token) return;

    const previousMessages = messages;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: prompt,
      },
    ]);

    setMessage("");
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/api/chat", {
        message: prompt,

        history: previousMessages.map((item) => ({
          role:
            item.role === "assistant"
              ? "model"
              : "user",
          content: item.content,
        })),

        ...(approvedId
          ? {
              approved_confirmation_id: approvedId,
            }
          : {}),
      });

      const data = response.data;
      const calls = data.tool_calls || [];

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            data.reply || "I have processed your request.",
        },
      ]);

      setToolCalls((previous) =>
        [...previous, ...calls].slice(-20)
      );

      for (const call of calls) {
        if (call.status !== "success") continue;

        if (call.tool === "preview_order") {
            const payload = parseToolPayload(call.result);

            if (payload.confirmation_id) {
              setConfirmationId(payload.confirmation_id);
              setOrderPreview(payload);
            }
          }

        if (call.tool === "place_order") {
          const payload = parseToolPayload(call.result);

          setConfirmationId(null);
          setOrderPreview(null);

          const orderId = payload.order_id ?? payload.id;
          const orderStatus = payload.status ?? "PLACED";
          const orderTotal =
            payload.total ?? payload.total_amount;

          if (orderId != null) {
            orderStatuses.current.set(
              String(orderId),
              orderStatus
            );
            setOrderToast({ id: orderId, status: orderStatus });
            setMessages((previous) => [
              ...previous,
              {
                role: "assistant",
                content:
                  `Order #${orderId} was placed successfully.` +
                  (orderTotal != null
                    ? ` Total: ₹${Number(orderTotal).toFixed(2)}.`
                    : "") +
                  " You can track it under My orders.",
              },
            ]);
          }
        }
      }

      await loadCart();
    } catch (err) {
      console.error("Chat request failed:", {
        status: err.response?.status,
        response: err.response?.data,
        message: err.message,
      });

      const detail =
        err.response?.data?.detail ||
        err.message ||
        "Something went wrong.";

      setError(detail);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

//   async function confirmOrder() {
//   if (!confirmationId || loading) return;

//   const currentId = confirmationId;

//   setLoading(true);
//   setError("");

//   try {
//     // Only the explicit frontend button can place the order.
//     const response = await api.post("/api/orders/place", {
//       confirmation_id: currentId,
//       confirmed: true,
//       high_value_confirmed : highValueApproved, // Include the high-value confirmation flag
//     });

//     const order = response.data;

//     setConfirmationId(null);
//     setOrderPreview(null);

//     setMessages(previous => [
//       ...previous,
//       {
//         role: "assistant",
//         content:
//           `Your order has been placed successfully! ` +
//           `Order ID: #${order.order_id}. ` +
//           `Total: ₹${Number(order.total).toFixed(2)}. ` +
//           `Track it anytime under My orders.`,
//       },
//     ]);

//     await loadCart();

//   } catch (err) {
//     const detail =
//       err.response?.data?.detail ||
//       "Could not place your order.";

//     setError(detail);

//   } finally {
//     setLoading(false);
//   }
// }
async function confirmOrder() {
  if (
    !confirmationId ||
    loading ||
    orderPlacementInProgress.current
  ) {
    return;
  }

  orderPlacementInProgress.current = true;

  const total = Number(
    orderPreview?.total ??
    orderPreview?.total_amount ??
    0
  );

  try {
    let highValueConfirmed = total <= 2000;

    if (total > 2000) {
      highValueConfirmed = highValueApproved || window.confirm(
        `Your order total is ₹${total.toFixed(2)}, which exceeds ₹2,000. Do you want to approve this amount?`
      );

      if (!highValueConfirmed) return;

      setHighValueApproved(true);
    }

    setLoading(true);
    setError("");

    const response = await api.post("/api/orders/place", {
      confirmation_id: confirmationId,
      confirmed: true,
      high_value_confirmed: highValueConfirmed
    });

    const orderId = response.data.order_id;
    const orderStatus = response.data.status ?? "PLACED";

    setConfirmationId(null);
    setOrderPreview(null);
    setHighValueApproved(false);
    if (orderId != null) {
      orderStatuses.current.set(String(orderId), orderStatus);
      setOrderToast({ id: orderId, status: orderStatus });
    }
    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        content:
          `Order #${orderId} was placed successfully. ` +
          `Total: ₹${Number(response.data.total).toFixed(2)}. ` +
          "You can track it under My orders.",
      },
    ]);

    await loadCart();
  } catch (err) {
    const detail =
      err.response?.data?.detail ||
      "Unable to place your order.";

    if (detail.toLowerCase().includes("already been used")) {
      setConfirmationId(null);
      setOrderPreview(null);
      setHighValueApproved(false);
      await loadCart();
      setError(
        "This checkout preview was already used. Check My orders for its status."
      );
    } else {
      setError(detail);
    }
  } finally {
    orderPlacementInProgress.current = false;
    setLoading(false);
  }
}


function cancelPreview() {
  setConfirmationId(null);
  setOrderPreview(null);
  setHighValueApproved(false);
  setError("");

  setMessages(previous => [
    ...previous,
    {
      role: "assistant",
      content: "Checkout cancelled. Your cart is unchanged. You can continue shopping whenever you're ready.",
    },
  ]);
}

  // async function confirmOrder() {
  //   if (!confirmationId || loading) return;

  //   setLoading(true);
  //   setError("");

  //   try {
  //     const response = await api.post("/api/orders/place", {
  //       confirmation_id: confirmationId,
  //       confirmed: true,
  //     });

  //     const order = response.data;

  //     setPlacedOrder({
  //       id: order.order_id,
  //       restaurant: order.restaurant || null,
  //       total: order.total,
  //       status: order.status,
  //     });

  //     setConfirmationId(null);
  //     setOrderPreview(null);

  //     setMessages((previous) => [
  //       ...previous,
  //       {
  //         role: "assistant",
  //         content: `Your order has been placed successfully! Order ID: #${order.order_id}.`,
  //       },
  //     ]);

  //     await loadCart();
  //   } catch (err) {
  //     console.error("Order placement failed:", err);
  //     setError(
  //       err.response?.data?.detail ||
  //       "Could not place your order. Please try again."
  //     );
  //   } finally {
  //     setLoading(false);
  //   }
  // }

//   async function confirmOrder() {
//   if (!confirmationId || loading) return;

//   const currentId = confirmationId;

//   setLoading(true);
//   setError("");

//   // Prevent reuse of the same confirmation.
//   setConfirmationId(null);

//   try {
//     const response = await api.post("/api/orders/place", {
//       confirmation_id: currentId,
//       confirmed: true,
//     });

//     const order = response.data;

//     setPlacedOrder({
//       id: order.order_id,
//       restaurant: order.restaurant || null,
//       total: order.total,
//       status: order.status,
//     });

//     setMessages((previous) => [
//       ...previous,
//       {
//         role: "assistant",
//         content:
//           `Your order #${order.order_id} was placed successfully! ` +
//           `Total: ₹${Number(order.total).toFixed(2)}.`,
//       },
//     ]);

//     await loadCart();
//   } catch (err) {
//     const detail =
//       err.response?.data?.detail ||
//       "Could not place your order.";

//     setError(detail);

//     setMessages((previous) => [
//       ...previous,
//       {
//         role: "assistant",
//         content: detail,
//       },
//     ]);
//   } finally {
//     setLoading(false);
//   }
// }
async function refreshPreview() {
  if (loading) return;

  setLoading(true);
  setError("");

  try {
    const response = await api.post("/api/orders/preview");

    setOrderPreview(response.data);
    setConfirmationId(response.data.confirmation_id);
    setHighValueApproved(false);

  } catch (err) {
    setError(
      err.response?.data?.detail ||
      "Could not refresh your checkout preview."
    );
  } finally {
    setLoading(false);
  }
}

  async function updateQuantity(dishId, quantity) {
    if (!dishId) return;

    try {
      if (quantity <= 0) {
        await api.delete(
          `/api/cart/items/${dishId}`
        );
      } else {
        await api.patch(
          `/api/cart/items/${dishId}`,
          { quantity }
        );
      }

      await loadCart();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Could not update cart."
      );
    }
  }

  async function removeItem(dishId) {
    if (!dishId) return;

    try {
      await api.delete(
        `/api/cart/items/${dishId}`
      );

      await loadCart();
    } catch (err) {
      console.error("Cart item removal failed:", err);
      setError(
        err.response?.data?.detail ||
        "Could not remove this item."
      );
    }
  }

  function logout() {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setProfile(null);
    setCart(null);
    setOrderToast(null);
    orderStatuses.current.clear();
    setMessages(INITIAL_MESSAGES);
    setToolCalls([]);
    setConfirmationId(null);
    setOrderPreview(null);
    setActiveTab("chat");
    setError("");
  }

  if (!token) {
    return (
      <AuthPage
        notice={error}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        profile={profile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        itemCount={items.length}
        onLogout={logout}
      />

      <main
        className={`main-area ${
          activeTab === "chat" ? "main-area-chat" : ""
        }`}
      >
        <Topbar
          activeTab={activeTab}
          itemCount={items.length}
          onOpenCart={() => setActiveTab("cart")}
          colorTheme={colorTheme}
          onToggleTheme={toggleColorTheme}
        />

        {activeTab === "chat" ? (
          <ChatPanel
            messages={messages}
            message={message}
            setMessage={setMessage}
            loading={loading}
            error={error}
            confirmationId={confirmationId}
            orderPreview={orderPreview}
            onSend={sendMessage}
            onConfirmOrder={confirmOrder}
            onRefreshPreview={refreshPreview}
            onCancelPreview={cancelPreview}
          />
        ) : activeTab === "cart" ? (
          <CartPage
            items={items}
            total={total}
            cartLoading={cartLoading}
            onRefresh={() => loadCart()}
            onQuantityChange={updateQuantity}
            onRemove={removeItem}
            onExplore={() => setActiveTab("chat")}
            onCheckout={() => {
              setActiveTab("chat");
              refreshPreview();
            }}
          />
        ) : activeTab === "profile" ? (
          <section className="profile-page">
            <div className="profile-page-heading">
              <h2>Delivery address</h2>
              <p>
                Update your address to refresh the coordinates used for
                delivery.
              </p>
            </div>

            <form
              className="profile-address-card"
              onSubmit={(event) => {
                event.preventDefault();
                handleUpdateDeliveryAddress(deliveryAddress);
              }}
            >
              <label className="field-label" htmlFor="delivery-address">
                Delivery address
              </label>
              <input
                id="delivery-address"
                className="profile-address-input"
                type="text"
                value={deliveryAddress}
                onChange={(event) =>
                  setDeliveryAddress(event.target.value)
                }
                placeholder="Enter your complete delivery address"
                autoComplete="street-address"
                disabled={profileUpdateLoading}
              />

              <div className="profile-coordinates">
                <span>Saved coordinates</span>
                <strong>
                  {profile?.latitude != null &&
                  profile?.longitude != null
                    ? `${profile.latitude}, ${profile.longitude}`
                    : "Not set"}
                </strong>
              </div>

              <button
                className="primary-button profile-update-button"
                type="submit"
                disabled={
                  profileUpdateLoading || !deliveryAddress.trim()
                }
              >
                {profileUpdateLoading
                  ? "Updating..."
                  : "Update address"}
              </button>

              {profileUpdateMessage && (
                <p className="profile-update-message" role="status">
                  {profileUpdateMessage}
                </p>
              )}
              {profileUpdateError && (
                <p className="profile-update-error" role="alert">
                  {profileUpdateError}
                </p>
              )}
            </form>
          </section>
        ) : (
          <OrdersPage
            api={api}
            onOpenCart={() => setActiveTab("cart")}
            onCartUpdated={() => loadCart()}
          />
        )}
      </main>

      <RightPanel
        items={items}
        total={total}
        toolCalls={toolCalls}
      />
      <OrderStatusToast
        order={orderToast}
        onClose={() => setOrderToast(null)}
      />
    </div>
  );
}