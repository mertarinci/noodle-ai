from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from model import get_model
from database import SessionLocal, ChatSession, ChatMessage
from schemas import ChatRequest, ChatResponse, SessionCreate, SessionResponse
from datetime import datetime, timezone
import uuid
import json
import asyncio

router = APIRouter(prefix="/chat", tags=["chat"])

# Health check endpoint
@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "chat-api"}

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/session", response_model=SessionResponse)
async def create_session(request: SessionCreate, db = Depends(get_db)):
    """Create a new chat session"""
    try:
        if not request or not request.user_id:
            raise HTTPException(status_code=400, detail="user_id is required")
            
        session_id = str(uuid.uuid4())
        
        
        if request.session_id:
            session_id = request.session_id
            
            # Already existing session?
            existing_session = db.query(ChatSession).filter(
                ChatSession.id == session_id,
                ChatSession.user_id == request.user_id
            ).first()
            if existing_session:
                return SessionResponse(session_id=session_id, created_at=existing_session.created_at)
        
        # New session
        new_session = ChatSession(id=session_id, user_id=request.user_id)
        db.add(new_session)
        db.commit()
        db.refresh(new_session)
        
        return SessionResponse(session_id=session_id, created_at=new_session.created_at)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create session: {str(e)}")

@router.get("/session/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str, user_id: str, db = Depends(get_db)):
    
    try:
        session = db.query(ChatSession).filter(
            ChatSession.id == session_id,
            ChatSession.user_id == user_id
        ).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        return SessionResponse(session_id=session_id, created_at=session.created_at)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get session: {str(e)}")

@router.delete("/history/{session_id}")
async def clear_session_history(session_id: str, user_id: str, db = Depends(get_db)):
    
    try:
        session = db.query(ChatSession).filter(
            ChatSession.id == session_id,
            ChatSession.user_id == user_id
        ).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        
        db.query(ChatMessage).filter(ChatMessage.session_id == session_id).delete()
        db.commit()
        
        return {"message": "Session history cleared"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to clear session history: {str(e)}")

@router.post("/")
async def chat_endpoint(request: ChatRequest, db = Depends(get_db)):
    
    try:
        model = get_model()
        if not model:
            raise HTTPException(status_code=503, detail="Model not available")
        
        # Validate request
        if not request.messages or len(request.messages) == 0:
            raise HTTPException(status_code=400, detail="No messages provided")
        
        # Validate session exists (session should be created through /session endpoint)
        session_id = request.session_id
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id is required")
            
        # Verify session exists
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Save only the last user message (avoid duplicates)
        last_message = request.messages[-1] if request.messages else None
        if last_message and last_message.role == "user":
            db_message = ChatMessage(
                session_id=session_id,
                role=last_message.role,
                content=last_message.content
            )
            db.add(db_message)
            db.commit()
        
        # Get conversation history from database
        db_messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.timestamp).all()
        
        # Convert database messages to the format expected by the model
        conversation_messages = []
        for msg in db_messages:
            role = msg.role if msg.role in ['user', 'assistant', 'system'] else 'user'
            conversation_messages.append({
                "role": role,
                "content": msg.content
            })
        
        # Limit conversation history to last 8 messages to avoid context overflow
        if len(conversation_messages) > 8:
            conversation_messages = conversation_messages[-8:]
    
        
        # Generate response using full conversation history
        response_text = model.generate_response(conversation_messages)
        
        # Save assistant response
        assistant_message = ChatMessage(
            session_id=session_id,
            role="assistant",
            content=response_text
        )
        db.add(assistant_message)
        db.commit()
        
        return ChatResponse(
            message=response_text,
            session_id=session_id,
            timestamp=datetime.now(timezone.utc)
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process chat: {str(e)}")

@router.post("/stream")
async def chat_stream(request: ChatRequest, db = Depends(get_db)):
 
    try:
        model = get_model()
        if not model:
            raise HTTPException(status_code=503, detail="Model not available")
        
        # Validate request
        if not request.messages or len(request.messages) == 0:
            raise HTTPException(status_code=400, detail="No messages provided")
        
 
        session_id = request.session_id
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id is required")
            
      
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
       
        last_message = request.messages[-1] if request.messages else None
        if last_message and last_message.role == "user":
            db_message = ChatMessage(
                session_id=session_id,
                role=last_message.role,
                content=last_message.content
            )
            db.add(db_message)
            db.commit()
        
        # Get conversation history from database
        db_messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.timestamp).all()
        
        # Convert data to model
        conversation_messages = []
        for msg in db_messages:
            conversation_messages.append({
                "role": msg.role,
                "content": msg.content
            })
        
  
        response_text = model.generate_response(conversation_messages)
        
        
        assistant_message = ChatMessage(
            session_id=session_id,
            role="assistant",
            content=response_text
        )
        db.add(assistant_message)
        db.commit()
        
        # Stream the response
        async def generate():
            try:
                
                words = response_text.split()
                chunk_size = 3  # Send 3 words at a time
                
                for i in range(0, len(words), chunk_size):
                    chunk_words = words[i:i + chunk_size]
                    chunk = ' '.join(chunk_words)
                    if i + chunk_size < len(words):
                        chunk += ' '  
                    
                    data = {
                        "content": chunk,
                        "session_id": session_id,
                        "finished": i + chunk_size >= len(words)
                    }
                    yield f"data: {json.dumps(data)}\n\n"
                    await asyncio.sleep(0.1)  
            except Exception as e:
                error_data = {
                    "error": f"Streaming error: {str(e)}",
                    "session_id": session_id,
                    "finished": True
                }
                yield f"data: {json.dumps(error_data)}\n\n"
        
        return StreamingResponse(generate(), media_type="text/event-stream")
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process streaming chat: {str(e)}")

@router.get("/sessions")
async def get_user_sessions(user_id: str, db = Depends(get_db)):
    """Get all chat sessions for a user"""
    try:
        sessions = db.query(ChatSession).filter(
            ChatSession.user_id == user_id
        ).order_by(ChatSession.created_at.desc()).all()
        
        return {
            "sessions": [
                {
                    "session_id": session.id,
                    "created_at": session.created_at.isoformat(),
                }
                for session in sessions
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get user sessions: {str(e)}")

@router.get("/history/{session_id}")
async def get_session_history(session_id: str, user_id: str, db = Depends(get_db)):
    
    try:
        session = db.query(ChatSession).filter(
            ChatSession.id == session_id,
            ChatSession.user_id == user_id
        ).first()
        
       
        if not session:
            return {
                "session_id": session_id,
                "messages": []
            }
        
        messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.timestamp).all()
        
        return {
            "session_id": session_id,
            "messages": [
                {
                    "role": msg.role,
                    "content": msg.content,
                    "timestamp": msg.timestamp
                }
                for msg in messages
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get session history: {str(e)}")
