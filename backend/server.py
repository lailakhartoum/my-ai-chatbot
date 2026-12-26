from typing import Literal

from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from fastapi.middleware.cors import CORSMiddleware

from supabase_client import authenticate_user
from chatbot import generate_response


app = FastAPI(title="NEXORA AI API")

security = HTTPBearer()


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173"
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Message structure sent by the frontend
class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=10000)


# Chat request: current message + temporary conversation history
class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=30)


# Verify the visitor using Supabase Anonymous Auth
def get_authenticated_context(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        user, user_client = authenticate_user(
            credentials.credentials
        )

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


# API welcome endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to NEXORA AI API"
    }


# Generate an AI response without saving conversations or messages
@app.post("/chat")
def chat(
    request: ChatRequest,
    context=Depends(get_authenticated_context)
):
    try:
        # Rebuild temporary history received from this visitor
        conversation_history = [
            {
                "role": item.role,
                "content": item.content
            }
            for item in request.history
        ]

        # Add the current message
        conversation_history.append({
            "role": "user",
            "content": request.message
        })

        # Generate the response using only the supplied history
        ai_response = generate_response(
            conversation_history
        )

        return {
            "reply": ai_response
        }

    except Exception as e:
        print("CHAT ERROR:", repr(e))

        raise HTTPException(
                status_code=503,
                detail="Both AI models are temporarily unavailable. Please try again in a few moments."
            )