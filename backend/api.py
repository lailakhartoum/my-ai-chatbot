from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
from groq import Groq
from database import (
    create_tables,
    get_or_create_user,
    create_converstaions,
    save_message,
    get_user_conversations,
    get_conversation_messages
)


app=FastAPI()

load_dotenv()
api_key=os.getenv("GROQ_API_KEY")
client=Groq(api_key=api_key)

create_tables()
user_id=get_or_create_user("laila")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message:str
    conversation_id:int

@app.get("/")
def home():
    return{"message":"Welcome to my AI API"}


@app.post("/conversations")
def new_conversation():
    conversation_id=create_converstaions(user_id)

    return{
        "conversation_id":conversation_id,
        "title":"New Chat"
    }

@app.get("/conversations")
def get_conversations():
    conversations = get_user_conversations(user_id)

    return{
        "conversation":[{
            "id": conversation[0],
            "title":conversation[1]
       } 
       for conversation in conversations
       ]
    }


@app.get("/conversations/{conversation_id}/messages")
def get_messages(conversation_id:int):
        messages = get_conversation_messages(conversation_id)

        return{
            "message":messages
        }

@app.post("/chat")
def chat(request:ChatRequest):

    save_message(
         request.conversation_id,
         "user",
         request.message
    )

    #save les message de conversation siya9 
    conversation_history=get_conversation_messages(
         request.conversation_id
    )

    completion = client.chat.completions.create(
         model="openai/gpt-oss-20b",
         messages=conversation_history
    )

    ai_response=completion.choices[0].message.content

    #save AI message 
    save_message(
         request.conversation_id,
         "assistant",
         ai_response
    )
    
    return{
        "reply": ai_response
    }