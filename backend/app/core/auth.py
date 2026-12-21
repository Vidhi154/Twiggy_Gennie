
import hashlib

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    user = db.query(User).filter(
        User.api_token_hash == token_hash
    ).first()

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )

    return user
