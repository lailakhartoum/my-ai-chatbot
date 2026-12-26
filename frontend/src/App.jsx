
import { useState, useRef, useEffect } from "react"
import {
  Send,
  Sparkles,
  Bot,
  Command,
  Zap,
  ArrowUp,
  BrainCircuit,
  Code2,
  Lightbulb,
  MessageCircle
} from "lucide-react"

import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeHighlight from "rehype-highlight"
import "highlight.js/styles/github-dark.css"

import { getAnonymousSession } from "./lib/auth"

function App() {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  const [accessToken, setAccessToken] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const API_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"

  const hasMessages = messages.length > 0

  // Authenticated backend requests
  async function apiFetch(path, options = {}) {
    if (!accessToken) {
      throw new Error("Authentication is not ready")
    }

    return fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`
      }
    })
  }

  // Initialize Supabase anonymous session
  useEffect(() => {
    let cancelled = false

    async function initializeApp() {
      try {
        const session = await getAnonymousSession()

        if (!cancelled) {
          setAccessToken(session.access_token)
        }
      } catch (error) {
        console.error("Authentication error:", error)
      } finally {
        if (!cancelled) {
          setAuthLoading(false)
        }
      }
    }

    initializeApp()

    return () => {
      cancelled = true
    }
  }, [])

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    })
  }, [messages, loading])

  // Send message
  async function handleSend() {
    const userMessage = input.trim()

    if (
      !userMessage ||
      loading ||
      authLoading ||
      !accessToken
    ) {
      return
    }

    const previousHistory = messages.map((message) => ({
      role: message.role,
      content: message.content
    }))

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userMessage
      }
    ])

    setInput("")
    setLoading(true)

    try {
      const response = await apiFetch("/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: userMessage,
          history: previousHistory
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || "Something went wrong."
        )
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "I couldn't generate a response."
        }
      ])

    } catch (error) {
      console.error("Chat error:", error)

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error.message ||
            "The AI service is temporarily unavailable. Please try again."
        }
      ])

    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function startNewChat() {
    if (loading) return
    setMessages([])
    setInput("")
    inputRef.current?.focus()
  }

  const suggestions = [
    {
      icon: <Lightbulb size={20} />,
      title: "Explore an idea",
      description: "Turn your thoughts into possibilities.",
      prompt: "Help me explore a creative idea."
    },
    {
      icon: <Code2 size={20} />,
      title: "Write some code",
      description: "Build, debug and understand code.",
      prompt: "Help me solve a programming problem."
    },
    {
      icon: <BrainCircuit size={20} />,
      title: "Learn something",
      description: "Understand complex topics simply.",
      prompt: "Teach me something interesting today."
    },
    {
      icon: <MessageCircle size={20} />,
      title: "Ask anything",
      description: "Let's think through a problem.",
      prompt: "I have a question. Can you help me?"
    }
  ]

  return (
    <div className="nexora-app">

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');

        * {
          box-sizing: border-box;
        }

        .nexora-app {
          --background: #0B090D;
          --surface: #121016;
          --surface-light: #1A151E;
          --rose: #E98BAD;
          --rose-light: #FFC2D7;
          --text: #F8EFF3;
          --muted: #A0949C;

          width: 100%;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: var(--text);
          background:
            radial-gradient(
              ellipse at 50% -15%,
              rgba(233,139,173,.14),
              transparent 48%
            ),
            var(--background);
          font-family: 'DM Sans', sans-serif;
        }

        .nexora-app button,
        .nexora-app input {
          font: inherit;
        }

        .nexora-topbar {
          height: 76px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 5%;
          border-bottom: 1px solid rgba(255,194,215,.09);
          background: rgba(11,9,13,.72);
          backdrop-filter: blur(18px);
        }

        .nexora-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .brand-icon {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(255,194,215,.35);
          border-radius: 14px;
          color: #170C12;
          background: linear-gradient(
            135deg,
            #FFC2D7,
            #E98BAD
          );
          box-shadow: 0 0 25px rgba(233,139,173,.2);
        }

        .brand-name {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -.7px;
        }

        .brand-caption {
          margin-top: 3px;
          color: var(--muted);
          font-size: 9px;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .system-status {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #B9AEB5;
          font-size: 11px;
          letter-spacing: 1px;
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #83D9A9;
          box-shadow: 0 0 12px #83D9A9;
        }

        .new-chat-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 15px;
          border: 1px solid rgba(233,139,173,.25);
          border-radius: 10px;
          color: var(--rose-light);
          background: rgba(233,139,173,.07);
          cursor: pointer;
          transition: .25s ease;
        }

        .new-chat-button:hover {
          border-color: var(--rose);
          background: rgba(233,139,173,.15);
          transform: translateY(-2px);
        }

        .welcome-screen {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 45px 20px;
          overflow-y: auto;
          animation: welcomeAppear .8s ease both;
        }

        .hero-orb {
          position: relative;
          width: 130px;
          height: 130px;
          display: grid;
          place-items: center;
          margin-bottom: 32px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(233,139,173,.17),
            transparent 70%
          );
        }

        .orb-inner {
          width: 78px;
          height: 78px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(255,194,215,.5);
          border-radius: 25px;
          color: var(--rose-light);
          background: linear-gradient(
            145deg,
            #39202E,
            #171019
          );
          box-shadow:
            0 0 35px rgba(233,139,173,.2),
            inset 0 0 20px rgba(233,139,173,.1);
          animation: floating 4s ease-in-out infinite;
        }

        .orb-ring {
          position: absolute;
          inset: 0;
          border: 1px solid rgba(233,139,173,.2);
          border-radius: 50%;
          animation: orbit 16s linear infinite;
        }

        .orb-ring::after {
          content: "";
          position: absolute;
          top: 15px;
          right: 19px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--rose-light);
          box-shadow: 0 0 14px var(--rose);
        }

        .welcome-eyebrow {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 19px;
          color: var(--rose);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 3px;
          text-transform: uppercase;
        }

        .welcome-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: clamp(43px, 6vw, 72px);
          font-weight: 600;
          line-height: 1.12;
          letter-spacing: -3px;
          text-align: center;
        }

        .gradient-text {
          color: transparent;
          background: linear-gradient(
            100deg,
            #FFC2D7,
            #E98BAD,
            #D9A6F5
          );
          background-clip: text;
          -webkit-background-clip: text;
        }

        .welcome-description {
          max-width: 480px;
          margin: 20px auto 0;
          color: var(--muted);
          font-size: 14px;
          line-height: 1.9;
          text-align: center;
        }

        .suggestion-grid {
          width: 100%;
          max-width: 650px;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 13px;
          margin-top: 42px;
        }

        .suggestion-card {
          display: flex;
          align-items: center;
          gap: 14px;
          min-height: 85px;
          padding: 17px;
          border: 1px solid rgba(255,194,215,.10);
          border-radius: 15px;
          color: var(--rose);
          background: linear-gradient(
            135deg,
            rgba(31,23,33,.9),
            rgba(18,15,21,.9)
          );
          text-align: left;
          cursor: pointer;
          transition: .3s ease;
        }

        .suggestion-card:hover {
          border-color: rgba(233,139,173,.5);
          background: rgba(233,139,173,.09);
          transform: translateY(-4px);
          box-shadow: 0 12px 30px rgba(0,0,0,.2);
        }

        .suggestion-title {
          color: var(--text);
          font-size: 13px;
          font-weight: 600;
        }

        .suggestion-description {
          margin-top: 5px;
          color: var(--muted);
          font-size: 11px;
        }

        .messages-area {
          flex: 1;
          overflow-y: auto;
          padding: 35px 20px;
          scroll-behavior: smooth;
        }

        .messages-container {
          width: 100%;
          max-width: 850px;
          margin: 0 auto;
        }

        .message-row {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 25px;
          animation: messageAppear .35s ease both;
        }

        .message-row.user {
          justify-content: flex-end;
        }

        .assistant-avatar {
          width: 35px;
          height: 35px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(233,139,173,.3);
          border-radius: 12px;
          color: var(--rose-light);
          background: #251722;
        }

        .message-bubble {
          max-width: min(80%, 680px);
          padding: 14px 18px;
          border-radius: 16px;
          font-size: 14px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .user-message {
          border: 1px solid rgba(233,139,173,.25);
          border-bottom-right-radius: 4px;
          color: #FFF2F7;
          background: linear-gradient(
            135deg,
            #593044,
            #38202F
          );
        }

        .assistant-message {
          max-width: 100%;
          padding: 7px 0;
          border: 0;
          color: #E9DFE5;
          background: transparent;
        }

        .markdown-content {
          width: 100%;
          color: #E9DFE5;
          font-size: 14px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .markdown-content p {
          margin: 0 0 12px;
        }

        .markdown-content h1,
        .markdown-content h2,
        .markdown-content h3 {
          margin: 17px 0 9px;
          color: #FFF2F7;
          line-height: 1.4;
        }

        .markdown-content strong {
          color: var(--rose-light);
        }

        .markdown-content ul,
        .markdown-content ol {
          padding-left: 25px;
          margin: 10px 0 15px;
        }

        .markdown-content li {
          margin: 5px 0;
        }

        .markdown-content li::marker {
          color: var(--rose);
        }

        .markdown-content :not(pre) > code {
          padding: 3px 6px;
          border: 1px solid rgba(233,139,173,.2);
          border-radius: 6px;
          color: var(--rose-light);
          background: rgba(233,139,173,.09);
          font-family: Consolas, monospace;
        }

        .markdown-content pre {
          max-width: 100%;
          overflow-x: auto;
          margin: 14px 0;
          padding: 16px;
          border: 1px solid rgba(255,194,215,.12);
          border-radius: 12px;
          background: #100D13 !important;
        }

        .markdown-content pre code {
          background: transparent !important;
          font-size: 13px;
        }

        .markdown-content blockquote {
          margin: 12px 0;
          padding: 5px 14px;
          border-left: 3px solid var(--rose);
          color: #BDAEB6;
          background: rgba(233,139,173,.06);
        }

        .table-wrapper {
          width: 100%;
          overflow-x: auto;
          margin: 15px 0;
          border: 1px solid rgba(233,139,173,.2);
          border-radius: 12px;
        }

        .markdown-content table {
          width: 100%;
          min-width: 450px;
          border-collapse: collapse;
          font-size: 13px;
        }

        .markdown-content th {
          padding: 12px;
          color: var(--rose-light);
          background: #2B1B27;
          text-align: left;
        }

        .markdown-content td {
          padding: 12px;
          border-top: 1px solid rgba(255,194,215,.09);
          color: #E9DFE5;
        }

        .markdown-content a {
          color: var(--rose-light);
        }

        .typing-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 13px;
        }

        .typing-indicator span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--rose);
          animation: typing 1s infinite ease-in-out;
        }

        .typing-indicator span:nth-child(2) {
          animation-delay: .15s;
        }

        .typing-indicator span:nth-child(3) {
          animation-delay: .3s;
        }

        .input-section {
          width: 100%;
          max-width: 900px;
          margin: 0 auto;
          padding: 15px 25px 22px;
        }

        .input-container {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 9px 10px 9px 19px;
          border: 1px solid rgba(233,139,173,.22);
          border-radius: 17px;
          background: rgba(24,18,26,.95);
          box-shadow: 0 12px 45px rgba(0,0,0,.25);
          transition: .25s ease;
        }

        .input-container:focus-within {
          border-color: rgba(233,139,173,.7);
          box-shadow:
            0 0 0 3px rgba(233,139,173,.07),
            0 12px 45px rgba(0,0,0,.25);
        }

        .chat-input {
          flex: 1;
          min-width: 0;
          padding: 12px 0;
          border: none;
          outline: none;
          color: var(--text);
          background: transparent;
          font-size: 14px;
        }

        .chat-input::placeholder {
          color: #82747E;
        }

        .send-button {
          width: 44px;
          height: 44px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: 0;
          border-radius: 13px;
          color: #211019;
          background: linear-gradient(
            135deg,
            #FFC2D7,
            #E98BAD
          );
          cursor: pointer;
          transition: .25s ease;
        }

        .send-button:hover:not(:disabled) {
          transform: translateY(-2px) scale(1.04);
          box-shadow: 0 0 22px rgba(233,139,173,.35);
        }

        .send-button:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .input-caption {
          margin-top: 12px;
          color: #776B74;
          font-size: 10px;
          text-align: center;
          letter-spacing: .4px;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          border-radius: 10px;
          background: #563346;
        }

        @keyframes floating {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-9px); }
        }

        @keyframes orbit {
          to { transform: rotate(360deg); }
        }

        @keyframes welcomeAppear {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes messageAppear {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes typing {
          0%, 60%, 100% {
            opacity: .35;
            transform: translateY(0);
          }
          30% {
            opacity: 1;
            transform: translateY(-5px);
          }
        }

        @media (max-width: 650px) {
          .nexora-topbar {
            height: 65px;
            padding: 0 17px;
          }

          .system-status {
            font-size: 9px;
          }

          .brand-name {
            font-size: 16px;
          }

          .welcome-title {
            font-size: 43px;
            letter-spacing: -2px;
          }

          .welcome-description {
            font-size: 12px;
          }

          .suggestion-grid {
            max-width: 400px;
            gap: 9px;
          }

          .suggestion-card {
            min-height: 80px;
            padding: 12px;
            gap: 9px;
          }

          .suggestion-description {
            font-size: 10px;
          }

          .messages-area {
            padding: 22px 14px;
          }

          .message-bubble {
            max-width: 88%;
            font-size: 13px;
          }

          .input-section {
            padding: 10px 13px 18px;
          }
        }

        @media (max-width: 420px) {
          .suggestion-grid {
            grid-template-columns: 1fr;
            max-width: 320px;
          }

          .welcome-title {
            font-size: 39px;
          }

          .welcome-eyebrow {
            font-size: 8px;
            letter-spacing: 2px;
          }

          .new-chat-button span {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
          }
        }


/* =====================================
   NEXORA AI — MOBILE RESPONSIVE
===================================== */

.nexora-app {
  width: 100%;
  width: 100vw;
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: hidden;
}

.nexora-topbar {
  padding-left: clamp(12px, 4vw, 50px);
  padding-right: clamp(12px, 4vw, 50px);
}

.input-section {
  padding-bottom: max(18px, env(safe-area-inset-bottom));
}

.chat-input {
  font-size: 16px;
}

button {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

@media (max-width: 600px) {

  .nexora-topbar {
    height: 64px;
    gap: 8px;
    padding: 0 12px;
  }

  .brand-icon {
    width: 36px;
    height: 36px;
    border-radius: 11px;
  }

  .brand-name {
    font-size: 15px;
  }

  .brand-caption {
    font-size: 8px;
    letter-spacing: 1.3px;
  }

  .system-status {
    gap: 6px;
    font-size: 8px;
    letter-spacing: .4px;
  }

  .new-chat-button {
    padding: 9px;
  }

  .welcome-screen {
    justify-content: flex-start;
    padding: 55px 17px 30px;
  }

  .hero-orb {
    width: 105px;
    height: 105px;
    margin-bottom: 25px;
  }

  .orb-inner {
    width: 67px;
    height: 67px;
  }

  .welcome-title {
    font-size: clamp(36px, 10vw, 48px);
    letter-spacing: -1.8px;
  }

  .welcome-description {
    max-width: 340px;
    font-size: 13px;
    line-height: 1.7;
  }

  .suggestion-grid {
    grid-template-columns: 1fr;
    width: 100%;
    max-width: 420px;
    margin-top: 30px;
  }

  .suggestion-card {
    min-height: 70px;
    padding: 14px;
  }

  .messages-area {
    padding: 20px 12px;
  }

  .message-row {
    gap: 8px;
    margin-bottom: 18px;
  }

  .message-bubble {
    max-width: 88%;
    padding: 12px;
    font-size: 14px;
  }

  .assistant-message {
    max-width: calc(100% - 43px);
    padding: 5px 0;
  }

  .input-section {
    padding: 10px 12px;
    padding-bottom: max(16px, env(safe-area-inset-bottom));
  }

  .input-container {
    gap: 7px;
    padding: 6px 7px 6px 13px;
    border-radius: 15px;
  }

  .chat-input {
    min-width: 0;
    font-size: 16px;
  }

  .send-button {
    width: 42px;
    height: 42px;
  }

  .input-caption {
    font-size: 9px;
  }
}

@media (max-width: 360px) {

  .system-status {
    display: none;
  }

  .welcome-title {
    font-size: 35px;
  }

  .welcome-description {
    font-size: 12px;
  }

  .message-bubble {
    max-width: 92%;
  }
}


      `}</style>

      {/* TOP BAR */}
      <header className="nexora-topbar">

        <div className="nexora-brand">
          <div className="brand-icon">
            <BrainCircuit size={23} />
          </div>

          <div>
            <h1 className="brand-name">NEXORA AI</h1>
            <p className="brand-caption">
              Intelligence space
            </p>
          </div>
        </div>

        <div className="system-status">
          <span className="status-dot" />
          {authLoading
            ? "CONNECTING"
            : accessToken
              ? "SYSTEM ONLINE"
              : "CONNECTION ERROR"}
        </div>

        <button
          className="new-chat-button"
          onClick={startNewChat}
          disabled={loading}
          title="New conversation"
        >
          <Sparkles size={16} />
          <span>New chat</span>
        </button>

      </header>

      {/* WELCOME */}
      {!hasMessages && (
        <section className="welcome-screen">

          <div className="hero-orb">
            <div className="orb-inner">
              <Bot size={43} strokeWidth={1.4} />
            </div>
            <div className="orb-ring" />
          </div>

          <div className="welcome-eyebrow">
            <Sparkles size={13} />
            NEXT GENERATION INTELLIGENCE
          </div>

          <h2 className="welcome-title">
            Think smarter.
            <br />
            <span className="gradient-text">
              Create beyond.
            </span>
          </h2>

          <p className="welcome-description">
            Your intelligent space to explore ideas,
            discover knowledge, solve problems and
            turn imagination into possibilities.
          </p>

          <div className="suggestion-grid">

            {suggestions.map((item, index) => (
              <button
                key={index}
                className="suggestion-card"
                onClick={() => {
                  setInput(item.prompt)
                  inputRef.current?.focus()
                }}
              >
                {item.icon}

                <div>
                  <p className="suggestion-title">
                    {item.title}
                  </p>

                  <p className="suggestion-description">
                    {item.description}
                  </p>
                </div>
              </button>
            ))}

          </div>
        </section>
      )}

      {/* CHAT MESSAGES */}
      {hasMessages && (
        <section className="messages-area custom-scrollbar">

          <div className="messages-container">

            {messages.map((message, index) => (
              <div
                key={index}
                className={`message-row ${
                  message.role === "user" ? "user" : ""
                }`}
              >

                {message.role === "assistant" && (
                  <div className="assistant-avatar">
                    <Sparkles size={17} />
                  </div>
                )}

                <div
                  className={`message-bubble ${
                    message.role === "user"
                      ? "user-message"
                      : "assistant-message"
                  }`}
                >

                  {message.role === "assistant" ? (
                    <div className="markdown-content">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeHighlight]}
                        components={{
                          table: ({ children }) => (
                            <div className="table-wrapper">
                              <table>{children}</table>
                            </div>
                          )
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    message.content
                  )}

                </div>
              </div>
            ))}

            {loading && (
              <div className="message-row">

                <div className="assistant-avatar">
                  <Sparkles size={17} />
                </div>

                <div className="assistant-message message-bubble">
                  <div className="typing-indicator">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>

              </div>
            )}

            <div ref={messagesEndRef} />

          </div>
        </section>
      )}

      {/* INPUT */}
      <footer className="input-section">

        <div className="input-container">

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                handleSend()
              }
            }}
            placeholder={
              authLoading
                ? "Connecting to NEXORA AI..."
                : "Ask anything. Think without limits..."
            }
            className="chat-input"
            disabled={authLoading || !accessToken || loading}
          />

          <button
            className="send-button"
            onClick={handleSend}
            disabled={
              !input.trim() ||
              loading ||
              authLoading ||
              !accessToken
            }
            title="Send message"
          >
            <ArrowUp size={21} />
          </button>

        </div>

        <p className="input-caption">
          <Zap
            size={11}
            style={{
              display: "inline",
              marginRight: 5
            }}
          />
          Powered by AI · Built for intelligent conversations
        </p>

      </footer>

    </div>
  )
}

export default App
