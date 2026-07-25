import json
import logging
from typing import Dict, List
from fastapi import WebSocket
from sqlalchemy.orm import Session
from app.models.notification import Notification
from app.schemas.notification import NotificationCreate

logger = logging.getLogger(__name__)

try:
    import httpx
    HAS_HTTPX = True
except ImportError:
    HAS_HTTPX = False

class NotificationConnectionManager:
    def __init__(self):
        # user_id -> list of active connections
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: int):
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error sending websocket message: {e}")

manager = NotificationConnectionManager()

async def send_push_notification(user_id: int, title: str, message: str, data: dict = None):
    # Mock sending an Expo push notification
    if HAS_HTTPX:
        # Assuming we would look up the user's expo_push_token here.
        # For now, we'll just mock the payload.
        push_token = f"ExponentPushToken[mock_token_for_user_{user_id}]"
        payload = {
            "to": push_token,
            "sound": "default",
            "title": title,
            "body": message,
            "data": data or {}
        }
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://exp.host/--/api/v2/push/send",
                    json=payload,
                    timeout=5.0
                )
                logger.info(f"[STEP 7] Push Notification Sent via HTTPX: Status {response.status_code}")
        except Exception as e:
            logger.error(f"[STEP 7] Failed to send push notification via httpx: {e}")
    else:
        logger.info(f"[STEP 7] MOCK PUSH to User {user_id}: {title} - {message}")

async def create_notification(db: Session, obj_in: NotificationCreate) -> Notification:
    # 1. Save to DB
    db_obj = Notification(
        recipient_user_id=obj_in.recipient_user_id,
        sender_user_id=obj_in.sender_user_id,
        title=obj_in.title,
        message=obj_in.message,
        type=obj_in.type,
        reference_id=obj_in.reference_id,
        reference_type=obj_in.reference_type
    )
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    logger.info(f"[STEP 5] Notification Saved To Database with ID: {db_obj.id}")

    # 2. Broadcast via WebSocket
    ws_message = {
        "id": db_obj.id,
        "title": db_obj.title,
        "message": db_obj.message,
        "type": db_obj.type,
        "reference_id": db_obj.reference_id,
        "reference_type": db_obj.reference_type,
        "is_read": db_obj.is_read,
        "created_at": db_obj.created_at.isoformat() if db_obj.created_at else None,
        "updated_at": db_obj.updated_at.isoformat() if db_obj.updated_at else None,
    }
    try:
        await manager.send_personal_message(ws_message, obj_in.recipient_user_id)
        logger.info(f"[STEP 6] Realtime Event Sent to User ID: {obj_in.recipient_user_id}")
    except Exception as e:
        logger.error(f"[STEP 6] Failed to send realtime event: {e}")

    # 3. Send Push Notification
    data = {
        "notification_id": db_obj.id,
        "type": db_obj.type,
        "reference_id": db_obj.reference_id,
        "reference_type": db_obj.reference_type
    }
    await send_push_notification(obj_in.recipient_user_id, obj_in.title, obj_in.message, data)

    return db_obj
