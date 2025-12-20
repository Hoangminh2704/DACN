"""
Data models and schemas for multi-merchant chatbot system
"""
from enum import Enum
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field


# ========================================
# ENUMS
# ========================================

class SourceType(str, Enum):
    """Loại nguồn dữ liệu"""
    PRODUCT = "PRODUCT"
    POLICY_PDF = "POLICY_PDF"


class IndexStatus(str, Enum):
    """Trạng thái indexing"""
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


# ========================================
# POLICY DOCUMENT MODEL
# ========================================

class PolicyDocument(BaseModel):
    """Metadata cho policy PDF của merchant"""
    id: str = Field(..., description="Unique policy ID")
    merchant_id: str = Field(..., description="Merchant/Store ID")
    policy_type: str = Field(..., description="return, warranty, shipping, payment, privacy")
    title: str = Field(..., description="Tiêu đề policy")
    file_name: str = Field(..., description="Tên file PDF")
    file_path: str = Field(..., description="Đường dẫn/URL đến file PDF")
    file_url: Optional[str] = Field(None, description="Public URL (nếu có)")
    checksum: str = Field(..., description="MD5/SHA256 hash của file để detect changes")
    version: int = Field(default=1, description="Version number")
    status: IndexStatus = Field(default=IndexStatus.PENDING, description="Trạng thái index")
    is_active: bool = Field(default=True, description="Policy có đang active không")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    indexed_at: Optional[datetime] = Field(None, description="Lần cuối index thành công")
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Extra metadata")

    class Config:
        json_schema_extra = {
            "example": {
                "id": "policy_123",
                "merchant_id": "merchant_456",
                "policy_type": "return",
                "title": "Chính sách đổi trả",
                "file_name": "return_policy.pdf",
                "file_path": "/uploads/policies/return_policy.pdf",
                "checksum": "abc123def456",
                "version": 1,
                "status": "COMPLETED",
                "is_active": True
            }
        }


# ========================================
# VECTOR METADATA MODEL
# ========================================

class VectorMetadata(BaseModel):
    """Metadata chuẩn cho mỗi vector trong vector store"""
    merchant_id: str = Field(..., description="Merchant ID (REQUIRED for filtering)")
    source_type: SourceType = Field(..., description="PRODUCT hoặc POLICY_PDF")
    source_id: str = Field(..., description="Product ID hoặc Policy ID")
    chunk_index: Optional[int] = Field(None, description="Index của chunk (cho PDF)")
    version: int = Field(default=1, description="Version để track changes")
    updated_at: str = Field(..., description="ISO timestamp")
    
    # Optional fields
    product_name: Optional[str] = None
    category: Optional[str] = None
    policy_type: Optional[str] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "merchant_id": "merchant_456",
                "source_type": "PRODUCT",
                "source_id": "product_789",
                "chunk_index": 0,
                "version": 1,
                "updated_at": "2025-12-20T10:00:00Z",
                "product_name": "iPhone 15",
                "category": "Electronics"
            }
        }


# ========================================
# INDEXING JOB LOG
# ========================================

class IndexingJob(BaseModel):
    """Log job indexing để tracking"""
    id: str = Field(..., description="Job ID")
    merchant_id: str = Field(..., description="Merchant ID")
    source_type: SourceType = Field(..., description="PRODUCT hoặc POLICY_PDF")
    source_id: str = Field(..., description="Product ID hoặc Policy ID")
    action: str = Field(..., description="add, update, delete")
    status: IndexStatus = Field(default=IndexStatus.PENDING)
    started_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    retry_count: int = Field(default=0)
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict)


# ========================================
# API REQUEST/RESPONSE MODELS
# ========================================

class ChatRequest(BaseModel):
    """Request cho chat endpoint"""
    merchant_id: str = Field(..., description="Merchant ID (REQUIRED)")
    message: str = Field(..., description="User message")
    session_id: Optional[str] = Field(None, description="Chat session ID")


class ChatResponse(BaseModel):
    """Response từ chat endpoint"""
    answer: str = Field(..., description="AI answer")
    sources: list[Dict[str, Any]] = Field(default_factory=list, description="Citations với sourceId, sourceType")
    merchant_id: str = Field(..., description="Merchant ID")


class SyncRequest(BaseModel):
    """Request để sync dữ liệu"""
    merchant_id: str = Field(..., description="Merchant ID")
    source_type: SourceType = Field(..., description="PRODUCT hoặc POLICY_PDF")
    action: str = Field(..., description="add, update, delete")
    source_id: str = Field(..., description="Product/Policy ID")
    data: Optional[Dict[str, Any]] = Field(None, description="Data payload (for add/update)")


class SyncResponse(BaseModel):
    """Response từ sync endpoint"""
    success: bool
    message: str
    job_id: Optional[str] = None
