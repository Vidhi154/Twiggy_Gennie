from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import evaluation
from app.database import Base, engine
from app import models
from app.routes.restaurants import router as restaurant_router
from app.routes.cart import router as cart_router
from app.routes.orders import router as order_router
from app.routes.profile import router as profile_router
from app.routes.chat import router as chat_router
from app.routes.auth import router as auth_router
app = FastAPI(
    title="Twiggy Gennie API",
    description="AI-powered food ordering application",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://twiggy-gennie.vercel.app/",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
app.include_router(evaluation.router)
app.include_router(restaurant_router)
app.include_router(order_router)
# app.include_router(restaurant.router)
app.include_router(cart_router)
app.include_router(profile_router)
app.include_router(chat_router)
app.include_router(auth_router)
# app.include_router(user.router)

@app.get("/")
def home():
    return {"message": "Welcome to the Twiggy Gennie API!"}

@app.get("/health")
def health_check():
    return {"status": "healthy",
            "service": "Twiggy commerce API"}