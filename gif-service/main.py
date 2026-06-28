from fastapi import FastAPI, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import os
import requests
import logging

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CHATWOOT_URL = os.getenv("CHATWOOT_URL")
CHATWOOT_ACCOUNT_ID = os.getenv("CHATWOOT_ACCOUNT_ID", "1")
CHATWOOT_API_TOKEN = os.getenv("CHATWOOT_API_TOKEN")
ALLOWED_GIFS = os.getenv("ALLOWED_GIFS", "").split(",")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.post("/send-gif")
async def send_gif(
    conversation_id: int = Form(...), 
    gif_name: str = Form(None), 
    gif_url: str = Form(None)
):
    if not CHATWOOT_API_TOKEN:
        raise HTTPException(status_code=500, detail="Token da API do Chatwoot não configurado.")

    gif_data = None
    filename = "gif.gif"

    if gif_url:
        try:
            r = requests.get(gif_url, timeout=10)
            if r.status_code == 200:
                gif_data = r.content
                filename = "external.gif"
            else:
                return {"success": False, "error": f"Erro ao baixar GIF: {r.status_code}"}
        except Exception as e:
            return {"success": False, "error": f"Erro na conexão com o GIF: {e}"}
    elif gif_name:
        if gif_name not in ALLOWED_GIFS:
            raise HTTPException(status_code=400, detail="GIF não permitido.")
        gif_path = os.path.join("gifs", gif_name)
        if not os.path.exists(gif_path):
            raise HTTPException(status_code=404, detail="GIF não encontrado.")
        with open(gif_path, "rb") as f:
            gif_data = f.read()
        filename = gif_name
    else:
        raise HTTPException(status_code=400, detail="Forneça gif_name ou gif_url.")

    url = f"{CHATWOOT_URL}/api/v1/accounts/{CHATWOOT_ACCOUNT_ID}/conversations/{conversation_id}/messages"
    headers = {
        "api_access_token": CHATWOOT_API_TOKEN
    }
    
    data = {
        "content": " ",
        "message_type": "outgoing",
        "private": "false"
    }
    
    try:
        files = {
            "attachments[]": (filename, gif_data, "image/gif")
        }
        response = requests.post(url, headers=headers, data=data, files=files)
        
        if response.status_code == 200:
            return {"success": True, "message": "GIF enviado com sucesso."}
        else:
            logger.error(f"Erro do Chatwoot: {response.status_code} - {response.text}")
            return {"success": False, "error": f"Erro na API do Chatwoot: {response.status_code}"}
    except Exception as e:
        logger.error(f"Erro interno: {e}")
        return {"success": False, "error": str(e)}
