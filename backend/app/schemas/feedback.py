from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class FeedbackCreate(BaseModel):
    student_comment: str

class FeedbackResponse(BaseModel):
    id: int
    complaint_id: int
    worker_id: int
    student_comment: str
    student_sentiment: Optional[str] = None
    student_sentiment_score: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True
