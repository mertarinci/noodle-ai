from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from routes import router as chat_router
from database import Base, engine
from model import get_model
import logging
import asyncio

# Logging part here
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Migrations and database integration part here
try:
    from migrate_db import migrate_database
    migrate_database()
    logger.info("Database migration completed successfully")
except Exception as e:
    logger.error(f"Error during database migration: {e}")

app = FastAPI(
    title="NoodleAI Chat API",
    description="FastAPI backend for chatting with Qwen3-0.6B model",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],  
    allow_headers=["*"], 
)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Global exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "detail": str(exc)}
    )

# Model startup part
@app.on_event("startup")
async def startup_event():
    """Model startup"""
    try:
        logger.info("Starting up NoodleAI Chat API...")
        logger.info("Initializing Qwen3-0.6B model...")
        
      
        asyncio.create_task(initialize_model())
        
        logger.info("Startup completed successfully")
    except Exception as e:
        logger.error(f"Error during startup: {e}")

async def initialize_model():
    """Initialize the model memory"""
    try:
        model = get_model()
        logger.info(f"Model initialized successfully: {model.get_model_info()}")
    except Exception as e:
        logger.error(f"Error initializing model: {e}")


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "NoodleAI Chat API",
        "version": "1.0.0",
        "model": "Qwen3-0.6B",
        "docs": "/docs",
        "health": "/health"
    }


app.include_router(chat_router)
