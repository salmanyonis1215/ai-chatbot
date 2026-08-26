import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {
  // =========================
  // USER
  // =========================

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [authPage, setAuthPage] = useState("login");

  // =========================
  // CHAT STATES
  // =========================

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);

  // =========================
  // CHECK LOGIN
  // =========================

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) {
      setUser(null);
    }
  }, []);

  // =========================
  // FETCH CONVERSATIONS
  // =========================

  const fetchConversations = async () => {
    const token = localStorage.getItem("token");

    if (!token) return;

    try {
      const response = await fetch(
        `${API_URL}/api/conversations`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch conversations"
        );
      }

      setConversations(data.conversations || []);

      // Select first conversation automatically
      if (
        data.conversations &&
        data.conversations.length > 0 &&
        !conversationId
      ) {
        setConversationId(data.conversations[0]._id);
      }
    } catch (error) {
      console.error(
        "Conversation history error:",
        error
      );
    }
  };

  // =========================
  // LOAD CONVERSATIONS AFTER LOGIN
  // =========================

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  // =========================
  // LOGIN
  // =========================

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
  };

  // =========================
  // LOGOUT
  // =========================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setMessages([]);
    setMessage("");
    setConversations([]);
    setConversationId(null);
  };

  // =========================
  // LOAD ONE CONVERSATION
  // =========================

  const selectConversation = async (id) => {
    const token = localStorage.getItem("token");

    if (!token) {
      handleLogout();
      return;
    }

    setConversationId(id);
    setMessages([]);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/conversations/${id}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load conversation"
        );
      }

      setMessages(data.messages || []);
    } catch (error) {
      console.error(
        "Load conversation error:",
        error
      );
    }
  };

  // =========================
  // CREATE NEW CHAT
  // =========================

  const createNewChat = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      handleLogout();
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/conversations`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            title: "New Chat",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to create conversation"
        );
      }

      const newConversation = data.conversation;

      setConversations((prev) => [
        newConversation,
        ...prev,
      ]);

      setConversationId(newConversation._id);
      setMessages([]);
      setMessage("");
    } catch (error) {
      console.error(
        "Create conversation error:",
        error
      );

      alert(error.message);
    }
  };

  // =========================
  // SEND MESSAGE
  // =========================

  const sendMessage = async (text = message) => {
    const cleanMessage = text.trim();

    if (!cleanMessage || loading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      handleLogout();
      return;
    }

    // Conversation is required
    if (!conversationId) {
      alert("Please create or select a chat first.");
      return;
    }

    // Show user message immediately
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: cleanMessage,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/chat`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            message: cleanMessage,
            conversationId: conversationId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Chat request failed"
        );
      }

      // Add AI response
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.message,
        },
      ]);

      // Refresh sidebar so updated conversation
      // moves to the top
      fetchConversations();
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${error.message}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // DELETE CONVERSATION
  // =========================

  const deleteConversation = async (id) => {
    const token = localStorage.getItem("token");

    if (!token) {
      handleLogout();
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/conversations/${id}`,
        {
          method: "DELETE",

          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to delete conversation"
        );
      }

      setConversations((prev) =>
        prev.filter(
          (conversation) =>
            conversation._id !== id
        )
      );

      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
        setMessage("");
      }
    } catch (error) {
      console.error(
        "Delete conversation error:",
        error
      );

      alert(error.message);
    }
  };

  // =========================
  // SUBMIT MESSAGE
  // =========================

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  // =========================
  // ENTER KEY
  // =========================

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();
      sendMessage();
    }
  };

  // =========================
  // AUTH SCREEN
  // =========================

  if (!user) {
    if (authPage === "login") {
      return (
        <Login
          onLogin={handleLogin}
          onSwitch={() =>
            setAuthPage("register")
          }
        />
      );
    }

    return (
      <Register
        onRegister={() =>
          setAuthPage("login")
        }
        onSwitch={() =>
          setAuthPage("login")
        }
      />
    );
  }

  // =========================
  // CHAT APPLICATION
  // =========================

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="logo">
          <div className="logo-icon">
            S
          </div>

          <h2>Salman AI</h2>
        </div>

        {/* NEW CHAT */}

        <button
          className="new-chat"
          onClick={createNewChat}
        >
          <span>＋</span>
          New Chat
        </button>

        <div className="sidebar-title">
          Recent Chats
        </div>

        {/* CHAT HISTORY */}

        <div className="chat-list">

          {conversations.length === 0 ? (

            <div className="chat-item">
              <span>💬</span>
              No chats yet
            </div>

          ) : (

            conversations.map(
              (conversation) => (

                <div
                  key={conversation._id}
                  className={`chat-item ${
                    conversationId ===
                    conversation._id
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    selectConversation(
                      conversation._id
                    )
                  }
                >

                  <span>💬</span>

                  <span
                    style={{
                      flex: 1,
                      overflow: "hidden",
                      textOverflow:
                        "ellipsis",
                      whiteSpace:
                        "nowrap",
                    }}
                  >
                    {conversation.title}
                  </span>

                  {/* DELETE */}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();

                      deleteConversation(
                        conversation._id
                      );
                    }}
                    style={{
                      border: "none",
                      background:
                        "transparent",
                      cursor: "pointer",
                    }}
                    title="Delete conversation"
                  >
                    🗑️
                  </button>

                </div>

              )
            )

          )}

        </div>

        {/* USER */}

        <div className="sidebar-user">

          <div className="user-avatar">
            {user.name
              ?.charAt(0)
              .toUpperCase()}
          </div>

          <div className="user-info">

            <strong>
              {user.name}
            </strong>

            <small>
              {user.email}
            </small>

          </div>

        </div>

        {/* SIDEBAR BOTTOM */}

        <div className="sidebar-bottom">

          <button>
            ⚙️ Settings
          </button>

          <button
            onClick={handleLogout}
          >
            🚪 Logout
          </button>

        </div>

      </aside>

      {/* CHAT */}

      <main className="chat-area">

        <header className="chat-header">

          <div>

            <h1>Salman AI</h1>

            <p>
              <span className="status-dot"></span>
              Online
            </p>

          </div>

        </header>

        {/* MESSAGES */}

        <section className="messages">

          {messages.length === 0 ? (

            <div className="welcome">

              <div className="welcome-icon">
                S
              </div>

              <h2>
                How can I help you today?
              </h2>

              <p>
                Hello {user.name}! Ask me
                anything. I can help you
                learn, code, brainstorm
                ideas, and much more.
              </p>

              <div className="suggestions">

                <button
                  onClick={() =>
                    sendMessage(
                      "Help me write JavaScript code"
                    )
                  }
                >
                  💻 Help me write code
                </button>

                <button
                  onClick={() =>
                    sendMessage(
                      "Explain something to me"
                    )
                  }
                >
                  📚 Explain something to me
                </button>

                <button
                  onClick={() =>
                    sendMessage(
                      "Give me project ideas"
                    )
                  }
                >
                  💡 Give me project ideas
                </button>

                <button
                  onClick={() =>
                    sendMessage(
                      "Help me write something"
                    )
                  }
                >
                  ✍️ Help me write something
                </button>

              </div>

            </div>

          ) : (

            <div className="message-container">

              {messages.map(
                (msg, index) => (

                  <div
                    key={index}
                    className={`message-row ${
                      msg.role === "user"
                        ? "user-row"
                        : "assistant-row"
                    }`}
                  >

                    <div
                      className={`message-avatar ${
                        msg.role === "user"
                          ? "user-avatar"
                          : "ai-avatar"
                      }`}
                    >
                      {msg.role === "user"
                        ? user.name
                            ?.charAt(0)
                            .toUpperCase()
                        : "S"}
                    </div>

                    <div
                      className={`message-bubble ${
                        msg.role === "user"
                          ? "user-message"
                          : "assistant-message"
                      }`}
                    >
                      {msg.content}
                    </div>

                  </div>

                )
              )}

              {/* TYPING */}

              {loading && (

                <div className="message-row assistant-row">

                  <div className="message-avatar ai-avatar">
                    S
                  </div>

                  <div className="message-bubble assistant-message typing">

                    <span></span>
                    <span></span>
                    <span></span>

                  </div>

                </div>

              )}

            </div>

          )}

        </section>

        {/* INPUT */}

        <div className="input-area">

          <form
            className="input-box"
            onSubmit={handleSubmit}
          >

            <input
              type="text"
              value={message}
              onChange={(e) =>
                setMessage(e.target.value)
              }
              onKeyDown={handleKeyDown}
              placeholder="Message Salman AI..."
              disabled={loading}
            />

            <button
              type="submit"
              className="send-button"
              disabled={
                loading ||
                !message.trim()
              }
            >
              {loading ? "..." : "➤"}
            </button>

          </form>

          <p className="disclaimer">
            Salman AI can make mistakes.
            Check important information.
          </p>

        </div>

      </main>

    </div>
  );
}

export default App;