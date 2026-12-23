
import { Plus, MessageSquare, Settings, PanelLeftClose, Send } from "lucide-react"
import { useState, useRef, useEffect } from "react"



function App() {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState([])
  const [conversations,setConversations]=useState([])
  const [currentConversationId, setCurrentConversationId]= useState(null)


  const messagesEndRef = useRef(null)
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      bahavior: "smooth"
    })
  }, [messages])


  useEffect(()=>{
    async function loadConversations(){
      try{
        const response = await
        fetch("http://127.0.0.1:8000/conversations")
        const data = await response.json()

        setConversations(data.conversations || [])
      }catch(error){
        console.error("Error loading conversations :",error)
      }
    }
    loadConversations()

  },[])



  async function handleSend() {

    console.log("Input:",input)
    console.log("Current conversation ID :",currentConversationId)

    if (!input.trim()) return
    if(!currentConversationId) return

    const userMessage = input
    setMessages((prevMessages) => [...prevMessages,
    {
      role: "user",
      content: userMessage
    }
    ])
    setInput("")

    try {
      const response = await fetch("http://127.0.0.1:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: userMessage,
          conversation_id:currentConversationId
        })
      })
      const data = await response.json()
      
      console.log("Status:", response.status)
      console.log("Response:", data)

      console.log(data)

      setMessages((prevMessages) => [
        ...prevMessages,
        {
          role: "assistant",
          content: data.reply
        }
      ])

    } catch (error) {
      console.error("Error:", error)

    }
  }

  async function handleNewChat(){
      try{
        const response = await
        fetch("http://127.0.0.1:8000/conversations",{
          method:"POST"
        })
        const data = await response.json()
        
        setCurrentConversationId(data.conversation_id)
        setMessages([])
        setInput("")

        setConversations((prev)=> [
          {
            id: data.conversation_id,title: data.title
          },...prev
        ])
      }catch(error){
        console.error("Error creating conversation:", error)
      }
  }


  return (
    <div className="flex min-h-screen bg-[#0D0B14] text-white">

      {/* Sidebar */}
      <aside className="w-72 bg-[#15121F] border-r border-white/10 p-5 flex flex-col">

        <div className="flex items-center justify-between mb-10">
          <h1 className="text-xl font-bold text-purple-400">
            My AI
          </h1>
          <PanelLeftClose className="text-gray-400" />
        </div>

        <button 
        onClick={handleNewChat}
        className="flex items-center gap-3 p-3 rounded-xl bg-purple-600 hover:bg-purple-700 transition">
          <Plus size={20} />
          New Chat
        </button>

        <div className="mt-8">
          <p className="text-xs text-gray-500 uppercase mb-4">
            Recent
          </p>

{(conversations || []).map((conversation) => (
  <div
    key={conversation.id}
    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer"
  >
    <MessageSquare size={18} className="text-purple-400" />

    <span className="text-sm text-gray-300">
      {conversation.title}
    </span>
  </div>
))}
        </div>

        <div className="mt-auto border-t border-white/10 pt-4">
          <button className="flex items-center gap-3 text-gray-400 hover:text-white">
            <Settings size={20} />
            Settings
          </button>
        </div>

      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col items-center h-screen p-6 min-w-0">

        {/* Welcome Message */}
        <div className="text-center mt-10">
          <h2 className="text-4xl font-bold mb-4">
            Welcome to <span className="text-purple-400">My AI</span>
          </h2>

          <p className="text-gray-400">
            How can I help you today?
          </p>
        </div>

        {/* Messages Area */}
        <div className="w-full max-w-3xl px-6 mt-10 space-y-4 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"
                }`}
            >
              <div
                className={`p-4 rounded-2xl max-w-[75%] ${message.role === "user"
                    ? "bg-purple-600 text-white"
                    : "bg-[#1B1726] text-gray-200"
                  }`}
              >
                {message.content}
              </div>
            </div>
          ))}
            <div ref={messagesEndRef}/>
        </div>

        {/* Message Input */}
        <div className="w-full max-w-3xl px-6 mt-auto pt-4">

          <div className="flex items-center gap-3 bg-[#1B1726] border border-white/10 rounded-2xl p-3">

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend()
              }}
              placeholder="Message My AI..."
              className="flex-1 bg-transparent outline-none text-white placeholder-gray-500 px-2"
            />

            <button
              onClick={handleSend}
              className="bg-purple-600 hover:bg-purple-700 p-3 rounded-xl transition"
            >
              <Send size={20} />
            </button>

          </div>

          <p className="text-center text-xs text-gray-600 mt-3">
            My AI can make mistakes. Check important information.
          </p>

        </div>

      </main>

    </div>
  )
}

export default App