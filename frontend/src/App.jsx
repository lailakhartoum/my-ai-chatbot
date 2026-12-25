
import {
  Plus,
  MessageSquare,
  Settings,
  PanelLeftClose,
  Send,
  Trash2,
  Sparkles,
  Bot,
  Command,
  ChevronDown,
  Zap,
  BrainCircuit
} from "lucide-react"

import { useState, useRef, useEffect } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeHighlight from "rehype-highlight"
import "highlight.js/styles/github-dark.css"
import { getAnonymousSession } from "./lib/auth"



function App() {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState([])
  const [conversations, setConversations] = useState([])
  const [currentConversationId, setCurrentConversationId] = useState(null)
  const [loading, setLoading] = useState(false)

  const [accessToken, setAccessToken] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)


  const hasMessages = messages.length > 0
  const messagesEndRef = useRef(null)


  //ajouter tokens for every demand
  async function apiFetch(path, options={}){
    if(!accessToken){
        throw new Error ("Authentification is not ready")
    }

      return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`
    }
  })
  }


  const API_URL = 
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"




  // Scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    })
  }, [messages])

  // Load conversations
// Initialize visitor session and load conversations
useEffect(() => {
  let cancelled = false

  async function initializeApp() {
    try {
      const session = await getAnonymousSession()
      setAccessToken(session.access_token)

      if (cancelled) return

      setAccessToken(session.access_token)

      const response = await fetch(
        `${API_URL}/conversations`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error("Unable to load conversations")
      }

      const data = await response.json()

      if (!cancelled) {
        setConversations(data.conversations || [])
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

  // Send message
  async function handleSend() {
    if (!input.trim() || !currentConversationId || loading) return

    const userMessage = input.trim()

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
        const response = await apiFetch("/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: userMessage,
            conversation_id: currentConversationId
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Chat request failed")
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "I couldn't generate a response."
        }
      ])

     const conversationsResponse = await apiFetch("/conversations")

      const conversationsData = await conversationsResponse.json()

      setConversations(conversationsData.conversations || [])

    } catch (error) {
      console.error("Chat error:", error)

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Something went wrong. Please try again."
        }
      ])

    } finally {
      setLoading(false)
    }
  }

  // Create new conversation
  async function handleNewChat() {
    try {
        const response = await apiFetch("/conversations",
        {
          method: "POST"
        }
      )

      if (!response.ok) {
        throw new Error("Unable to create conversation")
      }

      const data = await response.json()

      setCurrentConversationId(data.conversation_id)
      setMessages([])
      setInput("")

      setConversations((prev) => [
        {
          id: data.conversation_id,
          title: data.title
        },
        ...prev
      ])

    } catch (error) {
      console.error("Error creating conversation:", error)
    }
  }

  //load an existing conversations
  async function handleSelectConverstaion(id) {
    if (loading) return

    try {
        const response = await apiFetch(
        `/conversations/${id}/messages`
      )
      if (!response.ok) {
        throw new Error("Unable to load conversation message")

      }
      const data = await response.json()
      setCurrentConversationId(id)
      setMessages(data.message || [])
      setInput("")
    } catch (error) {
      console.log("Error loading conversation :", error)
    }
  }






  // Delete conversation
  async function handleDeleteConversation(id) {
    try {
          const response = await apiFetch(
  `/conversations/${id}`,
        {
          method: "DELETE"
        }
      )

      if (!response.ok) {
        throw new Error("Failed to delete conversation")
      }

      setConversations((prev) =>
        prev.filter((conversation) => conversation.id !== id)
      )

      if (currentConversationId === id) {
        setCurrentConversationId(null)
        setMessages([])
      }

    } catch (error) {
      console.error("Error deleting conversation:", error)
    }
  }


  return (
    <div className="ai-app">

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');

        * {
          box-sizing: border-box;
        }

        .ai-app {
          --bg: #080D10;
          --panel: #0D1518;
          --panel-light: #142326;
          --accent: #36E6B5;
          --accent-soft: #9BFFE1;
          --text: #F1F8F5;
          --muted: #849995;
          min-height: 100vh;
          display: flex;
          overflow: hidden;
          color: var(--text);
          background:
            radial-gradient(ellipse at 70% 15%, rgba(20, 95, 75, .13), transparent 40%),
            var(--bg);
          font-family: 'DM Sans', sans-serif;
        }

        .ai-app button, .ai-app input {
          font: inherit;
        }

        .sidebar {
          width: 275px;
          height: 100vh;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          padding: 25px 19px;
          background: rgba(13, 21, 24, .92);
          border-right: 1px solid rgba(130, 200, 180, .09);
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 38px;
        }

        .brand-logo {
          width: 43px;
          height: 43px;
          display: grid;
          place-items: center;
          border-radius: 14px;
          color: #07130F;
          background: linear-gradient(135deg, #9BFFE1, #28C99B);
          box-shadow: 0 0 25px rgba(54, 230, 181, .2);
        }

        .brand-name {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -.8px;
        }

        .brand-subtitle {
          margin-top: 2px;
          color: #6E9388;
          font-size: 9px;
          letter-spacing: 2.4px;
          text-transform: uppercase;
        }

        .sidebar-toggle {
          margin-left: auto;
          color: #71827D;
        }

        .new-chat {
          height: 48px;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 0 15px;
          border: 1px solid rgba(54, 230, 181, .27);
          border-radius: 12px;
          color: #BFFFF0;
          background: linear-gradient(110deg, rgba(54,230,181,.13), rgba(54,230,181,.04));
          cursor: pointer;
          transition: .25s ease;
        }

        .new-chat:hover {
          background: rgba(54,230,181,.19);
          border-color: var(--accent);
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(54,230,181,.08);
        }

        .history-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 34px 3px 14px;
          color: #6E8580;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
        }

        .history-count {
          padding: 3px 8px;
          border-radius: 20px;
          background: #192725;
          color: #A5C6B9;
          letter-spacing: 0;
        }

        .history-list {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
        }

        .conversation-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 10px;
          margin-bottom: 5px;
          border: 1px solid transparent;
          border-radius: 10px;
          color: #9CAFA9;
          font-size: 13px;
          cursor: default;
          transition: .2s;
        }

        .conversation-item:hover {
          background: rgba(255,255,255,.035);
        }

        .conversation-icon {
          color: #48CDA5;
          flex-shrink: 0;
        }

        .conversation-title {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .delete-btn {
          display: grid;
          place-items: center;
          padding: 5px;
          border: none;
          border-radius: 6px;
          color: #71847E;
          background: transparent;
          opacity: 0;
          cursor: pointer;
        }

        .conversation-item:hover .delete-btn {
          opacity: 1;
        }

        .delete-btn:hover {
          color: #FF8585;
          background: rgba(255, 80, 80, .1);
        }

        .empty-history {
          margin-top: 25px;
          color: #53635F;
          text-align: center;
          font-size: 12px;
        }

        .sidebar-footer {
          padding-top: 19px;
          margin-top: 15px;
          border-top: 1px solid rgba(130,200,180,.1);
        }

        .profile {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .profile-avatar {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(54,230,181,.3);
          border-radius: 12px;
          color: var(--accent);
          background: #142723;
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 700;
        }

        .profile-name {
          font-size: 13px;
          font-weight: 600;
        }

        .profile-caption {
          margin-top: 3px;
          color: #71827D;
          font-size: 11px;
        }

        .profile-settings {
          margin-left: auto;
          color: #748781;
          cursor: pointer;
        }

        .main-area {
          position: relative;
          display: flex;
          flex: 1;
          flex-direction: column;
          min-width: 0;
          height: 100vh;
        }

        .topbar {
          height: 73px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 34px;
          border-bottom: 1px solid rgba(130,200,180,.08);
          background: rgba(8,13,16,.4);
        }

        .topbar-title {
          display: flex;
          align-items: center;
          gap: 11px;
          color: #D5E5DF;
          font-size: 13px;
          font-weight: 600;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #39E6A8;
          box-shadow: 0 0 12px #39E6A8;
        }

        .online-label {
          color: #6EAA91;
          font-size: 11px;
          letter-spacing: .5px;
        }

        .welcome-screen {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 30px 20px;
          overflow-y: auto;
        }

        .hero-orb {
          position: relative;
          width: 115px;
          height: 115px;
          display: grid;
          place-items: center;
          margin-bottom: 30px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(54,230,181,.19), rgba(54,230,181,.015) 70%);
        }

        .hero-orb-inner {
          width: 76px;
          height: 76px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(90,255,205,.48);
          border-radius: 25px;
          color: #8BFFDA;
          background: linear-gradient(145deg, #183C32, #0B211C);
          box-shadow: 0 0 40px rgba(54,230,181,.17), inset 0 0 20px rgba(54,230,181,.1);
          animation: float 4s ease-in-out infinite;
        }

        .orb-ring {
          position: absolute;
          inset: -9px;
          border: 1px solid rgba(54,230,181,.16);
          border-radius: 50%;
          animation: rotate 15s linear infinite;
        }

        .orb-ring:after {
          content: "";
          position: absolute;
          top: 13px;
          right: 13px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #8BFFDA;
          box-shadow: 0 0 12px #36E6B5;
        }

        .welcome-eyebrow {
          margin-bottom: 18px;
          color: #72CDB0;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 4px;
          text-transform: uppercase;
        }

        .welcome-title {
          color: #F0F8F4;
          font-family: 'Space Grotesk', sans-serif;
          font-size: clamp(42px, 5vw, 65px);
          font-weight: 600;
          line-height: 1.1;
          letter-spacing: -3px;
          text-align: center;
        }

        .gradient-text {
          color: transparent;
          background: linear-gradient(100deg, #B1FFE7, #38D9A9, #8DECD0);
          background-clip: text;
          -webkit-background-clip: text;
        }

        .welcome-description {
          max-width: 430px;
          margin: 22px auto 0;
          color: #849995;
          font-size: 14px;
          line-height: 1.9;
          text-align: center;
        }

        .suggestion-grid {
          width: 100%;
          max-width: 570px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 13px;
          margin-top: 43px;
        }

        .suggestion-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 18px;
          border: 1px solid rgba(135,190,170,.12);
          border-radius: 14px;
          color: #6CE6BC;
          background: linear-gradient(135deg, rgba(25,54,45,.7), rgba(15,28,27,.65));
          text-align: left;
          cursor: pointer;
          transition: .25s;
        }

        .suggestion-card:hover {
          border-color: rgba(54,230,181,.45);
          background: rgba(38,91,72,.2);
          transform: translateY(-3px);
        }

        .suggestion-title {
          color: #DDEBE5;
          font-size: 13px;
          font-weight: 600;
        }

        .suggestion-description {
          margin-top: 4px;
          color: #82958E;
          font-size: 11px;
        }

        .messages-area {
          flex: 1;
          overflow-y: auto;
          padding: 35px 25px;
        }

        .messages-container {
          max-width: 790px;
          margin: auto;
        }

.message-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 18px;
  animation: fadeUp .35s ease both;
}

        .message-row.user {
          justify-content: flex-end;
        }

        .assistant-avatar {
          width: 34px;
          height: 34px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid rgba(54,230,181,.25);
          border-radius: 11px;
          color: #70EAC0;
          background: #142A23;
        }

.message-bubble {
  max-width: min(80%, 650px);
  padding: 13px 17px;
  border-radius: 15px;
  font-size: 14px;
  line-height: 1.5;
  white-space: normal;
  overflow-wrap: anywhere;
}

        .user-message {
          border: 1px solid rgba(54,230,181,.2);
          border-bottom-right-radius: 4px;
          color: #E9FFF7;
          background: linear-gradient(135deg, #174C3B, #12372D);
        }

.assistant-message {
  border: 1px solid rgba(140,190,170,.12);
  border-bottom-left-radius: 4px;
  color: #D4E3DC;
  background: #111C1D;
}

.assistant-message .markdown-content {
  line-height: 1.5;
}

.assistant-message .markdown-content p {
  margin: 0 0 7px;
}

.assistant-message .markdown-content h1,
.assistant-message .markdown-content h2,
.assistant-message .markdown-content h3 {
  margin: 12px 0 6px;
}

.assistant-message .markdown-content ol,
.assistant-message .markdown-content ul {
  margin: 5px 0 9px;
}

.assistant-message .markdown-content li {
  margin: 3px 0;
}

        .typing-indicator {
          display: flex;
          gap: 5px;
          align-items: center;
          padding: 12px;
        }

        .typing-indicator span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #55DDB0;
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
          max-width: 850px;
          margin: 0 auto;
          padding: 18px 25px 22px;
        }

        .chat-input-container {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 9px 10px 9px 20px;
          border: 1px solid rgba(117,190,160,.2);
          border-radius: 17px;
          background: rgba(17,31,29,.9);
          box-shadow: 0 12px 45px rgba(0,0,0,.2);
          transition: .25s;
        }

        .chat-input-container:focus-within {
          border-color: rgba(54,230,181,.65);
          box-shadow: 0 0 0 3px rgba(54,230,181,.06), 0 12px 45px rgba(0,0,0,.2);
        }

        .chat-input {
          flex: 1;
          min-width: 0;
          padding: 10px 0;
          border: none;
          outline: none;
          color: #E5F4ED;
          background: transparent;
          font-size: 14px;
        }

        .chat-input::placeholder {
          color: #687F77;
        }

        .send-button {
          width: 43px;
          height: 43px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border: none;
          border-radius: 12px;
          color: #062119;
          background: linear-gradient(135deg, #A1FFE0, #35DDAA);
          cursor: pointer;
          transition: .2s;
        }

        .send-button:hover:not(:disabled) {
          transform: scale(1.06);
          box-shadow: 0 0 22px rgba(54,230,181,.3);
        }

        .send-button:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .input-caption {
          margin-top: 12px;
          color: #61736D;
          font-size: 10px;
          text-align: center;
          letter-spacing: .3px;
        }

        .custom-scrollbar::-webkit-scrollbar,
        .history-list::-webkit-scrollbar,
        .messages-area::-webkit-scrollbar {
          width: 5px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb,
        .history-list::-webkit-scrollbar-thumb,
        .messages-area::-webkit-scrollbar-thumb {
          border-radius: 10px;
          background: #29443B;
        }

        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        @keyframes rotate {
          to { transform: rotate(360deg); }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes typing {
          0%, 60%, 100% { opacity: .35; transform: translateY(0); }
          30% { opacity: 1; transform: translateY(-5px); }
        }

        @media (max-width: 760px) {
          .sidebar {
            width: 75px;
            padding: 20px 10px;
          }

          .brand {
            justify-content: center;
          }

          .brand-info,
          .sidebar-toggle,
          .new-chat span,
          .history-heading,
          .conversation-title,
          .delete-btn,
          .sidebar-footer .profile-info,
          .profile-settings {
            display: none;
          }

          .new-chat {
            justify-content: center;
            padding: 0;
          }

          .conversation-item {
            justify-content: center;
            padding: 12px 5px;
          }

          .profile {
            justify-content: center;
          }

          .topbar {
            padding: 0 17px;
          }

          .welcome-title {
            letter-spacing: -2px;
          }

          .suggestion-grid {
            max-width: 430px;
          }

          .suggestion-card {
            padding: 13px;
            gap: 9px;
          }

          .suggestion-description {
            font-size: 10px;
          }
        }

        @media (max-width: 480px) {
          .suggestion-grid {
            grid-template-columns: 1fr;
            max-width: 330px;
            margin-top: 25px;
          }

          .welcome-title {
            font-size: 39px;
          }

          .welcome-description {
            font-size: 12px;
          }

          .message-bubble {
            max-width: 88%;
            font-size: 13px;
          }

          .input-section {
            padding: 12px;
          }
}

/* =========================================
   NEXORA AI — ASSISTANT RESPONSE LAYOUT
   Assistant: open on the chat background
   User: keep the original message bubble
========================================= */

.message-row:not(.user) {
  width: 100%;
  align-items: flex-start;
}

.message-row:not(.user) .message-bubble,
.message-row:not(.user) .assistant-message {
  width: 100%;
  max-width: 100%;
  padding: 8px 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  color: #D4E3DC;
}

.message-row.user .message-bubble,
.message-row.user .user-message {
  max-width: min(80%, 650px);
}

/* =========================================
   MARKDOWN CONTENT
========================================= */

.markdown-content {
  width: 100%;
  max-width: 100%;
  color: #D4E3DC;
  font-size: 14px;
  line-height: 1.7;
  white-space: normal;
  overflow-wrap: anywhere;
}

.markdown-content > *:first-child {
  margin-top: 0;
}

.markdown-content > *:last-child {
  margin-bottom: 0;
}

.markdown-content p {
  margin: 0 0 9px;
}

.markdown-content h1,
.markdown-content h2,
.markdown-content h3 {
  margin: 15px 0 7px;
  color: #F1F8F5;
  font-weight: 700;
  line-height: 1.35;
}

.markdown-content h1 { font-size: 22px; }
.markdown-content h2 { font-size: 19px; }
.markdown-content h3 { font-size: 16px; }

.markdown-content strong {
  color: #9BFFE1;
  font-weight: 700;
}

.markdown-content ul,
.markdown-content ol {
  display: block;
  margin: 8px 0 12px;
  padding-left: 28px;
}

.markdown-content ul { list-style: disc; }
.markdown-content ol { list-style: decimal; }

.markdown-content li {
  display: list-item;
  margin: 4px 0;
  padding-left: 4px;
  line-height: 1.55;
}

.markdown-content li::marker {
  color: #36E6B5;
}

.markdown-content li p {
  margin: 0;
}

.markdown-content ul ul { list-style: circle; }
.markdown-content ol ol { list-style: lower-alpha; }

/* Inline code */

.markdown-content :not(pre) > code {
  padding: 2px 6px;
  border: 1px solid rgba(54, 230, 181, .18);
  border-radius: 6px;
  color: #9BFFE1;
  background: rgba(54, 230, 181, .08);
  font-family: Consolas, "Courier New", monospace;
  font-size: .9em;
}

/* Code blocks */

.markdown-content pre,
.markdown-content pre.code-block {
  max-width: 100%;
  overflow-x: auto;
  margin: 13px 0;
  padding: 15px;
  border: 1px solid #30363D;
  border-radius: 12px;
  background: #0D1117 !important;
  line-height: 1.65;
  white-space: pre;
}

.markdown-content pre code {
  padding: 0;
  border: 0;
  color: #E6EDF3;
  background: transparent !important;
  font-family: "Fira Code", Consolas, "Courier New", monospace;
  font-size: 13px;
  white-space: pre;
}

/* Blockquotes */

.markdown-content blockquote {
  margin: 12px 0;
  padding: 5px 14px;
  border-left: 3px solid #36E6B5;
  color: #AABDB5;
  background: rgba(54, 230, 181, .05);
}

.markdown-content blockquote p {
  margin: 4px 0;
}

/* Tables — matches the ReactMarkdown .table-wrapper renderer */

.markdown-content .table-wrapper {
  display: block;
  width: 100%;
  max-width: 100%;
  margin: 16px 0;
  overflow-x: auto;
  overflow-y: hidden;
  border: 1px solid rgba(54, 230, 181, .20);
  border-radius: 12px;
  background: #0D1919;
  scrollbar-width: thin;
  scrollbar-color: #287C68 transparent;
}

.markdown-content .table-wrapper table {
  width: 100%;
  min-width: 520px;
  border-collapse: collapse;
  table-layout: auto;
  color: #D4E3DC;
  background: #0D1919;
  font-size: 13px;
  line-height: 1.6;
  text-align: left;
}

.markdown-content .table-wrapper thead {
  background: rgba(54, 230, 181, .12);
}

.markdown-content .table-wrapper th {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(54, 230, 181, .22);
  color: #9BFFE1;
  font-weight: 700;
  white-space: nowrap;
}

.markdown-content .table-wrapper td {
  padding: 13px 16px;
  border-bottom: 1px solid rgba(130, 200, 180, .09);
  color: #D4E3DC;
  line-height: 1.6;
  vertical-align: top;
  overflow-wrap: break-word;
}

.markdown-content .table-wrapper tbody tr:last-child td {
  border-bottom: 0;
}

.markdown-content .table-wrapper tbody tr {
  transition: background .2s ease;
}

.markdown-content .table-wrapper tbody tr:hover {
  background: rgba(54, 230, 181, .055);
}

.markdown-content .table-wrapper td strong {
  color: #9BFFE1;
}

.markdown-content .table-wrapper::-webkit-scrollbar {
  height: 5px;
}

.markdown-content .table-wrapper::-webkit-scrollbar-thumb {
  border-radius: 10px;
  background: #287C68;
}

/* Links and separators */

.markdown-content a {
  color: #72D9FF;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.markdown-content a:hover {
  color: #9BFFE1;
}

.markdown-content hr {
  margin: 15px 0;
  border: 0;
  border-top: 1px solid rgba(130, 200, 180, .15);
}

/* =========================================
   MOBILE RESPONSIVE
========================================= */

@media (max-width: 480px) {
  .message-row:not(.user) .message-bubble,
  .message-row:not(.user) .assistant-message {
    max-width: 100%;
  }

  .message-row.user .message-bubble,
  .message-row.user .user-message {
    max-width: 88%;
  }

  .markdown-content {
    font-size: 13px;
  }

  .markdown-content pre,
  .markdown-content pre.code-block {
    padding: 12px;
  }

  .markdown-content pre code {
    font-size: 12px;
  }

  .markdown-content .table-wrapper table {
    min-width: 440px;
    font-size: 12px;
  }

  .markdown-content .table-wrapper th,
  .markdown-content .table-wrapper td {
    padding: 10px 12px;
  }
}



      `}</style>

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-logo">
            <BrainCircuit size={23} />
          </div>

          <div className="brand-info">
            <h1 className="brand-name">NEXORA AI</h1>
            <p className="brand-subtitle">Intelligence space</p>
          </div>

          <PanelLeftClose
            size={18}
            className="sidebar-toggle"
          />
        </div>

        <button
          onClick={handleNewChat}
          disabled={authLoading || !accessToken}
          className="new-chat"
        >
          <Plus size={19} />
          <span>New conversation</span>
        </button>

        <div className="history-heading">
          <span>YOUR HISTORY</span>
          <span className="history-count">
            {conversations.length}
          </span>
        </div>

        <div className="history-list custom-scrollbar">

          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              onClick={() => handleSelectConverstaion(conversation.id)}
              className={`conversation-item ${currentConversationId === conversation.id ? "active" : ""
                }`}
            >
              <MessageSquare
                size={17}
                className="conversation-icon"
              />

              <span className="conversation-title">
                {conversation.title}
              </span>

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteConversation(conversation.id)

                }
                }
                className="delete-btn"
                title="Delete conversation"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}

          {conversations.length === 0 && (
            <p className="empty-history">
              No conversations yet
            </p>
          )}

        </div>

        <div className="sidebar-footer">
          <div className="profile">

            <div className="profile-avatar">
              AI
            </div>

            <div className="profile-info">
              <p className="profile-name">AI Assistant</p>
              <p className="profile-caption">Personal workspace</p>
            </div>

            <Settings
              size={19}
              className="profile-settings"
            />

          </div>
        </div>

      </aside>

      {/* MAIN AREA */}
      <main className="main-area">

        {/* TOP BAR */}
        <header className="topbar">

          <div className="topbar-title">
            <div className="status-dot" />
            <span>AI Workspace</span>
            <ChevronDown size={15} color="#71847D" />
          </div>

          <span className="online-label">
            ● SYSTEM ONLINE
          </span>

        </header>

        {/* WELCOME SCREEN */}
        {!hasMessages && (
          <section className="welcome-screen">

            <div className="hero-orb">
              <div className="hero-orb-inner">
                <Bot size={43} strokeWidth={1.3} />
              </div>
              <div className="orb-ring" />
            </div>

            <div className="welcome-eyebrow">
              <Sparkles
                size={12}
                style={{
                  display: "inline",
                  marginRight: 8
                }}
              />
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
              discover knowledge, solve complex problems
              and turn imagination into possibilities.
            </p>

            <div className="suggestion-grid">

              <button
                className="suggestion-card"
                onClick={() =>
                  setInput("Help me explore a creative idea.")
                }
              >
                <Sparkles size={21} />

                <div>
                  <p className="suggestion-title">
                    Creative intelligence
                  </p>
                  <p className="suggestion-description">
                    Explore ideas and possibilities
                  </p>
                </div>
              </button>

              <button
                className="suggestion-card"
                onClick={() =>
                  setInput("Help me solve a technical problem.")
                }
              >
                <Command size={21} />

                <div>
                  <p className="suggestion-title">
                    Advanced problem solving
                  </p>
                  <p className="suggestion-description">
                    Find solutions and new perspectives
                  </p>
                </div>
              </button>

            </div>

          </section>
        )}

        {/* MESSAGES */}
        {hasMessages && (
          <section className="messages-area custom-scrollbar">

            <div className="messages-container">

              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`message-row ${message.role === "user" ? "user" : ""
                    }`}
                >

                  {message.role === "assistant" && (
                    <div className="assistant-avatar">
                      <Sparkles size={17} />
                    </div>
                  )}

                  <div
                    className={`message-bubble ${message.role === "user"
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
  <div className="nexora-table-container">
    <table className="nexora-table">
      {children}
    </table>
  </div>
),
thead: ({ children }) => (
  <thead>{children}</thead>
),
tbody: ({ children }) => (
  <tbody>{children}</tbody>
),
tr: ({ children }) => (
  <tr>{children}</tr>
),
th: ({ children }) => (
  <th style={{
    background: "#263445",
    color: "#A5D6FF",
    padding: "12px",
    border: "1px solid white"
  }}>
    {children}
  </th>
),

td: ({ children }) => (
  <td style={{
    padding: "12px",
    border: "1px solid white",
    color: "white"
  }}>
    {children}
  </td>
),

      pre: ({ children }) => (
        <pre className="code-block">
          {children}
        </pre>
      ),
      code: ({ className, children, ...props }) => (
        <code className={className} {...props}>
          {children}
        </code>
      ),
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
        <div className="input-section">

          <div className="chat-input-container">

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend()
              }}
              placeholder="Ask anything. Think without limits..."
              className="chat-input"
            />

            <button
              onClick={handleSend}
              disabled={
                !input.trim() ||
                !currentConversationId ||
                loading ||
                authLoading ||
                !accessToken
              }              
              className="send-button"
              title="Send message"
            >
              <Send size={18} />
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

        </div>

      </main>
    </div>
  )
}

export default App
