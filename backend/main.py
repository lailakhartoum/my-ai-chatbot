
#print("hello , I' m your first chatbot ")

import os
from dotenv import load_dotenv
from groq import Groq
import sqlite3
from database import create_tables,get_or_create_user,save_message,get_user_message

load_dotenv()

api_key=os.getenv("GROQ_API_KEY")

print(api_key is not None)

client= Groq(api_key=api_key)

create_tables()
username=input("Enter your name: ")

user_id = get_or_create_user(username)

messages = get_user_message(user_id)

print("Your user ID: ",user_id)

while True:
    message_user=input("You : ")
    if message_user.lower() == "exit":
        print("Goodbye !")
        break

    save_message(user_id,"user",message_user)
    messages.append(
                    {"role":"user",
                     "content":message_user
                    }
                )
    response = client.chat.completions.create(
    model="openai/gpt-oss-20b",
    messages=messages
    )

    print(response.choices[0].message.content)
    message_assistant=response.choices[0].message.content

    save_message(user_id, "assistant", message_assistant)
    messages.append({"role":"assistant",
                    "content":response.choices[0].message.content
                    })
    
