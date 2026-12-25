
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from supabase_client import authenticate_user
from chatbot import extract_memories, generate_response


app = FastAPI(title="NEXORA AI API")

security = HTTPBearer()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    conversation_id: str


def get_authenticated_context(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        print("Authorization token received:", bool(credentials.credentials))
        print("Token length:", len(credentials.credentials))
        user, user_client = authenticate_user(credentials.credentials)

        return {
            "user": user,
            "client": user_client
        }
    except Exception as e:
        print("AUTHENTICATION ERROR:", repr(e))

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token."
        )


@app.get("/")
def home():
    return {"message": "Welcome to NEXORA AI API"}


@app.post("/conversations")
def new_conversation(context=Depends(get_authenticated_context)):

    user = context["user"]
    db = context["client"]

    result = db.table("conversations").insert({
        "user_id": user.id,
        "title": "New Chat"
    }).execute()

    return {
        "conversation_id": result.data[0]["id"],
        "title": "New Chat"
    }


@app.get("/conversations")
def get_conversations(context=Depends(get_authenticated_context)):

    db = context["client"]

    result = (
        db.table("conversations")
        .select("id, title")
        .order("created_at", desc=True)
        .execute()
    )

    return {"conversations": result.data}


@app.get("/conversations/{conversation_id}/messages")
def get_messages(
    conversation_id: str,
    context=Depends(get_authenticated_context)
):

    db = context["client"]

    result = (
        db.table("messages")
        .select("role, content")
        .eq("conversation_id", conversation_id)
        .order("created_at")
        .execute()
    )

    return {"message": result.data}



@app.post("/chat")
def chat(
    request: ChatRequest,
    context=Depends(get_authenticated_context)
):
    user = context["user"]
    db = context["client"]

    # Check that this conversation belongs to the visitor
    conversation = (
        db.table("conversations")
        .select("id, title")
        .eq("id", request.conversation_id)
        .eq("user_id", user.id)
        .execute()
    )

    if not conversation.data:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    # Save visitor message
    db.table("messages").insert({
        "conversation_id": request.conversation_id,
        "user_id": user.id,
        "role": "user",
        "content": request.message
    }).execute()

    # Extract and save visitor memories
    new_memories = extract_memories(request.message)

    for memory in new_memories:
        db.table("memories").insert({
            "user_id": user.id,
            "memory": memory
        }).execute()

    # Retrieve conversation history
    history_result = (
        db.table("messages")
        .select("role, content")
        .eq("conversation_id", request.conversation_id)
        .order("created_at")
        .execute()
    )

    conversation_history = history_result.data

    # Generate conversation title from the first user message
    if conversation.data[0]["title"] == "New Chat":

        first_user_message = next(
            (
                msg["content"]
                for msg in conversation_history
                if msg["role"] == "user"
            ),
            None
        )

        if first_user_message:
            title = " ".join(first_user_message.split())

            if len(title) > 50:
                title = title[:47] + "..."

            db.table("conversations").update({
                "title": title
            }).eq(
                "id", request.conversation_id
            ).eq(
                "user_id", user.id
            ).execute()

    # Retrieve only this visitor's memories
    memories_result = (
        db.table("memories")
        .select("memory")
        .eq("user_id", user.id)
        .execute()
    )

    memories = [
        item["memory"] for item in memories_result.data
    ]

    # Generate NEXORA response
    ai_response = generate_response(
        conversation_history,
        memories
    )

    # Save assistant response
    db.table("messages").insert({
        "conversation_id": request.conversation_id,
        "user_id": user.id,
        "role": "assistant",
        "content": ai_response
    }).execute()

    return {"reply": ai_response}



@app.delete("/conversations/{conversation_id}")
def remove_conversation(
    conversation_id: str,
    context=Depends(get_authenticated_context)
):

    db = context["client"]

    result = (
        db.table("conversations")
        .delete()
        .eq("id", conversation_id)
        .execute()
    )

    return {"message": "Conversation deleted successfully"}
