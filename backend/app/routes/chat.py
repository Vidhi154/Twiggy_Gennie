
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field

from app.core.auth import get_current_user
from app.models.user import User
from app.services.genie_agent import run_genie
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["Genie AI"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[dict] = Field(default_factory=list)
    approved_confirmation_id: str | None = None


@router.post("/chat")
async def chat_with_genie(
    data: ChatRequest,
    authorization: str = Header(..., alias="Authorization"),
    user: User = Depends(get_current_user)
):
    try:
        result = await run_genie(
            message=data.message,
            authorization=authorization,
            history=data.history,
            approved_confirmation_id=data.approved_confirmation_id
        )

        return result

    
    except Exception as error:
        import traceback

        logger.exception("GENIE AGENT FAILED")

        print("\n========== FULL GENIE ERROR ==========")
        print("Error:", repr(error))

        if isinstance(error, BaseExceptionGroup):
            for index, sub_error in enumerate(error.exceptions, 1):
                print(f"\n--- SUB-EXCEPTION {index} ---")
                traceback.print_exception(sub_error)

        else:
            traceback.print_exc()

        print("======================================\n")

        raise HTTPException(
            status_code=500,
            detail=f"Genie agent error: {str(error)}"
        )

