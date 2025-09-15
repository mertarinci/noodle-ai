from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class Message(BaseModel):
    role: str = Field(..., description="Role of the message sender (user, assistant, system)")
    content: str = Field(..., description="Message content")
    timestamp: Optional[datetime] = None



class ChatRequest(BaseModel):
    messages: List[Message] = Field(..., description="Conversation messages")
    session_id: Optional[str] = Field(None, description="Session ID for tracking")



class ChatResponse(BaseModel):
    message: str
    session_id: str
    timestamp: datetime



class SessionCreate(BaseModel):
    session_id: Optional[str] = Field(None, description="Frontend-provided session ID")
    user_id: str = Field(..., description="User ID for session ownership")


class SessionResponse(BaseModel):
    session_id: str
    created_at: datetime
