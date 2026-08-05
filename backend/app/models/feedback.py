from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base

class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, unique=True)
    worker_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    student_comment = Column(String, nullable=False)
    student_sentiment = Column(String, nullable=True) # Positive, Neutral, Negative, Unknown
    student_sentiment_score = Column(Float, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    complaint = relationship("Complaint", backref="feedback")
    worker = relationship("User", foreign_keys=[worker_id], backref="feedbacks_received")
