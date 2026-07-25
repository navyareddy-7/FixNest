from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class NotificationBase(BaseModel):
    title: str
    message: str
    type: Optional[str] = None
    reference_id: Optional[int] = None
    reference_type: Optional[str] = None

class NotificationCreate(NotificationBase):
    recipient_user_id: int
    sender_user_id: Optional[int] = None

class NotificationResponse(NotificationBase):
    id: int
    recipient_user_id: int
    sender_user_id: Optional[int] = None
    is_read: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True
