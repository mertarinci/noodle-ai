from sqlalchemy import Column, String, Text, TIMESTAMP
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
import uuid
from database import Base

class Message(Base):
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(Text, nullable=False)
    user_id = Column(UUID(as_uuid=True), nullable=True)
    role = Column(String, nullable=False) 
    content = Column(Text, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())
