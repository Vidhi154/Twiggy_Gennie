
import hashlib
from datetime import datetime, timezone

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.auth_session import AuthSession
from app.models.user import User

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    auth_session = db.query(AuthSession).filter(
        AuthSession.token_hash == token_hash
    ).first()

    if auth_session is not None:
        expiry = auth_session.expires_at

        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)

        if expiry <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=401,
                detail="Authentication session expired. Please sign in again."
            )

        user = db.get(User, auth_session.user_id)
        if user is not None:
            return user

    user = db.query(User).filter(
        User.api_token_hash == token_hash
    ).first()
    print("EVAL AUTH DEBUG")
    print("Token hash:", token_hash[:10])
    print("User found:", user is not None)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )

    return user
