from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import evaluation
from app.database import Base, engine
from app import models
app = FastAPI(
    title="Twiggy Gennie API",
    description="AI-powered food ordering application",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
app.include_router(evaluation.router)
# app.include_router(order.router)
# app.include_router(restaurant.router)
# app.include_router(user.router)

@app.get("/")
def home():
    return {"message": "Welcome to the Twiggy Gennie API!"}

@app.get("/health")
def health_check():
    return {"status": "healthy",
            "service": "Twiggy commerce API"}