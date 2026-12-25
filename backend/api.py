from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import os
from chatbot import extract_memories, generate_response
from dotenv import load_dotenv

from database import (
    create_tables,
    get_or_create_user,
    create_converstaions,
    save_message,
    get_user_conversations,
    get_conversation_messages,
    get_user_memories,
    save_memory,
    delete_conversation
)


app=FastAPI()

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
        "conversations":[{
            "id": conversations[0],
            "title":conversations[1]
       } 
       for conversations in conversations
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
    
    new_memories = extract_memories(request.message)
    for memory in new_memories:
         save_memory(user_id,memory)

    #save les message de conversation siya9 
    conversation_history = get_conversation_messages(
        request.conversation_id
    )

    memories = get_user_memories(user_id)

    ai_response = generate_response(
        conversation_history,
        memories
    )
    

    #save AI message 
    save_message(
         request.conversation_id,
         "assistant",
         ai_response
    )
    
    return{
        "reply": ai_response
    }


@app.delete("/conversations/{conversation_id}")
def remove_conversation(conversation_id: int):
     delete_conversation(conversation_id, user_id)

     return{
          "message": "Conversation deleted successfully"
     }