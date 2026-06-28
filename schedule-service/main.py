import os
import sqlite3
import datetime
import requests
import logging
from fastapi import FastAPI, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

CHATWOOT_URL = os.getenv("CHATWOOT_URL", "http://rails:3000")
CHATWOOT_ACCOUNT_ID = os.getenv("CHATWOOT_ACCOUNT_ID", "1")
CHATWOOT_API_TOKEN = os.getenv("CHATWOOT_API_TOKEN")

DB_DIR = "data"
DB_PATH = os.path.join(DB_DIR, "schedule.db")

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def init_db():
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS scheduled_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            scheduled_at TIMESTAMP NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending'
        )
    """)
    conn.commit()
    conn.close()

def check_and_send_messages():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    cursor.execute(
        "SELECT id, conversation_id, content FROM scheduled_messages WHERE status = 'pending' AND scheduled_at <= ?",
        (now,)
    )
    messages = cursor.fetchall()
    
    if not messages:
        conn.close()
        return

    logger.info(f"Encontradas {len(messages)} mensagens agendadas prontas para envio.")
    
    headers = {
        "api_access_token": CHATWOOT_API_TOKEN,
        "Content-Type": "application/json"
    }

    for msg_id, conv_id, content in messages:
        url = f"{CHATWOOT_URL}/api/v1/accounts/{CHATWOOT_ACCOUNT_ID}/conversations/{conv_id}/messages"
        payload = {
            "content": content,
            "message_type": "outgoing",
            "private": False
        }
        try:
            logger.info(f"Enviando mensagem para conversa {conv_id}...")
            response = requests.post(url, headers=headers, json=payload, timeout=10)
            if response.status_code == 200:
                logger.info(f"Mensagem {msg_id} enviada com sucesso.")
                cursor.execute("UPDATE scheduled_messages SET status = 'sent' WHERE id = ?", (msg_id,))
            else:
                logger.error(f"Erro ao enviar mensagem {msg_id}: {response.status_code} - {response.text}")
                cursor.execute("UPDATE scheduled_messages SET status = 'failed' WHERE id = ?", (msg_id,))
        except Exception as e:
            logger.error(f"Exceção ao enviar mensagem {msg_id}: {e}")
            cursor.execute("UPDATE scheduled_messages SET status = 'failed' WHERE id = ?", (msg_id,))
            
    conn.commit()
    conn.close()

scheduler = BackgroundScheduler()
scheduler.add_job(check_and_send_messages, 'interval', seconds=30)

@app.on_event("startup")
def startup_event():
    init_db()
    if not CHATWOOT_API_TOKEN:
        logger.warning("CHATWOOT_API_TOKEN nao esta configurado!")
    scheduler.start()

@app.on_event("shutdown")
def shutdown_event():
    scheduler.shutdown()

@app.post("/schedule")
async def schedule_message(
    conversation_id: int = Form(...),
    content: str = Form(...),
    scheduled_at: str = Form(...)  # Expected format: "YYYY-MM-DD HH:MM:SS"
):
    try:
        dt = datetime.datetime.strptime(scheduled_at, "%Y-%m-%d %H:%M:%S")
    except ValueError:
        raise HTTPException(status_code=400, detail="Formato de data inválido. Use YYYY-MM-DD HH:MM:SS")
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO scheduled_messages (conversation_id, content, scheduled_at, status) VALUES (?, ?, ?, 'pending')",
        (conversation_id, content, scheduled_at)
    )
    conn.commit()
    msg_id = cursor.lastrowid
    conn.close()
    
    logger.info(f"Mensagem {msg_id} agendada para {scheduled_at} na conversa {conversation_id}.")
    return {"success": True, "message_id": msg_id, "scheduled_at": scheduled_at}
