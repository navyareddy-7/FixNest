from pydantic import BaseModel
from datetime import datetime

class AlertResponse(BaseModel):
    id: int
    worker_id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class AlertUpdate(BaseModel):
    is_read: bool
