"""
Policy Sync Routes
API endpoints for syncing manual policies to Qdrant
Called by Node.js backend when policies are created/updated/deleted
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from services.policy_sync import policy_sync_service


router = APIRouter()


class PolicySyncRequest(BaseModel):
    policy_id: str
    store_id: str
    policy_type: str
    title: str
    content: str
    description: Optional[str] = None


@router.post("/sync/policy")
async def sync_policy(request: PolicySyncRequest):
    """
    Sync a manual policy to vector DB
    Called by Node.js backend when policy is created or updated
    """
    try:
        result = await policy_sync_service.sync_policy_to_vector_db(
            policy_id=request.policy_id,
            store_id=request.store_id,
            policy_type=request.policy_type,
            title=request.title,
            content=request.content,
            description=request.description
        )
        
        if result["success"]:
            return {
                "success": True,
                "message": "Policy synced to AI successfully"
            }
        else:
            raise HTTPException(status_code=500, detail=result.get("error", "Sync failed"))
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/sync/policy/{policy_id}")
async def delete_policy_sync(policy_id: str, store_id: str):
    """
    Delete policy from vector DB
    Called by Node.js backend when policy is deleted
    """
    try:
        success = await policy_sync_service.delete_policy_from_vector_db(policy_id, store_id)
        
        if success:
            return {
                "success": True,
                "message": "Policy removed from AI successfully"
            }
        else:
            raise HTTPException(status_code=500, detail="Delete failed")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
