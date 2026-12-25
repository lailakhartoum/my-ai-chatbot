import sqlite3

def create_tables():
    connection = sqlite3.connect("chatbot.db")

    cursor = connection.cursor()

    connection.execute("PRAGMA foreign_keys = ON")

    cursor.execute("""
            create table if not exists users (
            id integer primary key autoincrement,
            username text unique not null
            )
        """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            conversation_id INTEGER,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (conversation_id) REFERENCES conversations(id)
        )
    """)



    cursor.execute("""
    create table if not exists conversations(
        id INTEGER Primary key autoincrement,
        user_id integer not null,
        title text not null,
        foreign key (user_id) references users(id)
    )
    """)


    cursor.execute("PRAGMA table_info(conversations)")
    columns = [column[1] for column in cursor.fetchall()]

    if "titel" in columns:
        cursor.execute("""
            CREATE TABLE conversations_new (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL DEFAULT 'New Chat',
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)

        cursor.execute("""
            INSERT INTO conversations_new (id, user_id, title)
            SELECT id, user_id, COALESCE(NULLIF(title, ''), titel)
            FROM conversations
        """)

        cursor.execute("DROP TABLE conversations")
        cursor.execute("ALTER TABLE conversations_new RENAME TO conversations")


    cursor.execute("""
        create table if not exists memories(
        id integer primary key autoincrement,
        user_id integer not null,
        memory text not null,
        created_at timestamp default current_timestamp,
        foreign key (user_id) references users(id)
        )
        """)

    connection.commit()
    connection.close()


#save memories
def save_memory(user_id,memory):
    connection=sqlite3.connect("chatbot.db")
    cursor=connection.cursor()

    cursor.execute("""
        insert into memories(user_id,memory)
        values(?,?)
    """,(user_id,memory))

    connection.commit()
    connection.close()


def get_user_memories(user_id):
    connection=sqlite3.connect("chatbot.db")
    cursor=connection.cursor()

    cursor.execute("""
        select memory 
        from memories
        where user_id=?
    """,(user_id,))

    rows = cursor.fetchall()
    connection.close()

    return[row[0] for row in rows]


def get_or_create_user(username):

    connection=sqlite3.connect("chatbot.db")
    connection.execute("PRAGMA foreign_keys= ON")

    cursor=connection.cursor()

    cursor.execute(
        "insert or ignore into users (username) values (?)",
        (username,)
    )

    connection.commit()

    cursor.execute(
        "select id from users where username=?",
        (username,)
    )
    user=cursor.fetchone()
    connection.close()

    return user[0]


def save_message(convresation_id, role, content):
    connection=sqlite3.connect("chatbot.db",timeout=30)
    connection.execute("PRAGMA foreign_keys = ON")

    cursor = connection.cursor()
    
    cursor.execute(
        """
        insert into messages (conversation_id, role, content)
        values(?,?,?)
        """,
        (convresation_id,role,content)
    )

    if role == "user":
        cursor.execute(
            """
            update conversations
            set title=?
            where id =?
            And title='New Chat'
            """,
            (content[:30],convresation_id)
        )
        print("update rows:", cursor.rowcount)


    connection.commit()
    connection.close()


def get_user_message(user_id):
    connection = sqlite3.connect("chatbot.db")
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute("""
        SELECT
            messages.id,
            messages.role,
            messages.content,
            messages.conversation_id
        FROM messages
        INNER JOIN conversations
            ON messages.conversation_id = conversations.id
        WHERE conversations.user_id = ?
        ORDER BY messages.id ASC
    """, (user_id,))

    messages = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return messages


def get_conversation_messages(conversation_id):

    connection=sqlite3.connect("chatbot.db")
    cursor=connection.cursor()

    cursor.execute("""
        select role,content from messages
        where conversation_id=?
        order by id
        """,
        (conversation_id,))

    rows = cursor.fetchall()
    connection.close()
    
    messages=[]

    for role,content in rows :
        messages.append({
          "role":role,
          "content":content  
        })
    
    return messages

def get_user_conversations(user_id):

    connection=sqlite3.connect("chatbot.db")
    cursor=connection.cursor()

    cursor.execute("""
        select id , title 
        from conversations
        where user_id=?
        order by id desc
        """,(user_id,))

    conversations=cursor.fetchall()
    connection.close()

    return conversations
    



def create_converstaions(user_id,title="New Chat"):
    connection=sqlite3.connect("chatbot.db")
    cursor=connection.cursor()

    cursor.execute("""
        insert into conversations (user_id,title)
        values(?,?)
    """,(user_id,title))

    connection.commit()
    convrsation_id = cursor.lastrowid

    connection.close()

    return convrsation_id


def delete_conversation(conversation_id,user_id):
    connection= sqlite3.connect("chatbot.db")
    cursor=connection.cursor()
    cursor.execute("""
        delete from conversations
        where id = ?
        and id in(
            select id from conversations
            where id=? and user_id=?
        )
    """, (conversation_id,conversation_id,user_id))
    
    cursor.execute("""
        delete from conversations
        where id = ? and user_id= ?
    """, (conversation_id,user_id))
    
    connection.commit()
    connection.close