"""
Document Routes
Handles document upload, listing, viewing, and deletion with Supabase Storage
"""
import os
import uuid
from typing import Optional
from datetime import datetime

from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from supabase import create_client, Client

from services.document_processor import document_processor
from config.settings import settings


router = APIRouter()

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

BUCKET_NAME = "store-documents"

ALLOWED_EXTENSIONS = {".pdf"}
MAX_FILE_SIZE = 10 * 1024 * 1024


class DocumentRecord(BaseModel):
    id: str
    store_id: str
    file_name: str
    file_url: str
    document_type: str
    file_size: int
    status: str
    uploaded_at: str
    indexed_at: Optional[str] = None


documents_db = {}


def get_storage_path(store_id: str, filename: str) -> str:
    """Get Supabase storage path for file"""
    return f"store-{store_id}/documents/{filename}"


def validate_pdf(file: UploadFile) -> None:
    """Validate uploaded file"""
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Only PDF files are allowed."
        )


async def process_document_background(
    file_url: str,
    store_id: str,
    document_id: str,
    document_type: str,
    file_name: str
):
    """Background task to process PDF from URL and index into vector DB"""
    try:
        import tempfile
        import requests
        
        response = requests.get(file_url)
        
        with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
            tmp_file.write(response.content)
            tmp_path = tmp_file.name
        
        result = await document_processor.process_pdf(
            file_path=tmp_path,
            store_id=store_id,
            document_id=document_id,
            document_type=document_type,
            file_name=file_name
        )
        
        import os
        os.unlink(tmp_path)
        
        if document_id in documents_db:
            if result["success"]:
                documents_db[document_id]["status"] = "indexed"
                documents_db[document_id]["indexed_at"] = datetime.utcnow().isoformat()
            else:
                documents_db[document_id]["status"] = "failed"
                documents_db[document_id]["error"] = result.get("error", "Unknown error")
                
    except Exception as e:
        print(f"Background processing error: {str(e)}")
        if document_id in documents_db:
            documents_db[document_id]["status"] = "failed"
            documents_db[document_id]["error"] = str(e)


@router.post("/stores/{store_id}/documents/upload")
async def upload_document(
    store_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    document_type: str = "general"
):
    """
    Upload a PDF document to Supabase Storage
    
    Args:
        store_id: Store identifier
        file: PDF file to upload
        document_type: Type of document (policy, catalog, guide, manual, etc.)
        
    Returns:
        Document record with processing status
    """
    try:
        validate_pdf(file)
        
        content = await file.read()
        file_size = len(content)
        
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size is {MAX_FILE_SIZE / 1024 / 1024}MB"
            )
        
        document_id = str(uuid.uuid4())
        
        original_name = file.filename
        safe_filename = f"{document_id}_{original_name}"
        storage_path = get_storage_path(store_id, safe_filename)
        
        try:
            print(f"📤 Uploading to bucket: {BUCKET_NAME}, path: {storage_path}")
            upload_response = supabase.storage.from_(BUCKET_NAME).upload(
                path=storage_path,
                file=content,
                file_options={"content-type": "application/pdf"}
            )
            print(f"✅ Upload successful: {upload_response}")
        except Exception as e:
            print(f"❌ Upload failed: {str(e)}")
            print(f"Error type: {type(e).__name__}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to upload to storage: {str(e)}"
            )
        
        file_url = supabase.storage.from_(BUCKET_NAME).get_public_url(storage_path)
        
        doc_record = {
            "id": document_id,
            "store_id": store_id,
            "file_name": original_name,
            "file_url": file_url,
            "storage_path": storage_path,
            "document_type": document_type,
            "file_size": file_size,
            "status": "processing",
            "uploaded_at": datetime.utcnow().isoformat(),
            "indexed_at": None
        }
        
        documents_db[document_id] = doc_record
        
        background_tasks.add_task(
            process_document_background,
            file_url,
            store_id,
            document_id,
            document_type,
            original_name
        )
        
        return {
            "success": True,
            "document": doc_record,
            "message": "Document uploaded successfully. Processing in background."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


@router.get("/stores/{store_id}/documents")
async def list_documents(store_id: str, document_type: Optional[str] = None):
    """
    List all documents for a store by querying Supabase Storage
    
    Args:
        store_id: Store identifier
        document_type: Optional filter by document type
        
    Returns:
        List of document records
    """
    try:
        print(f"📋 Listing documents for store: {store_id}")
        
        store_prefix = f"store-{store_id}/documents/"
        
        try:
            files_response = supabase.storage.from_(BUCKET_NAME).list(f"store-{store_id}/documents")
            print(f"📊 Supabase response: {files_response}")
        except Exception as e:
            print(f"⚠️ Supabase list error: {str(e)}")
            files_response = []
        
        documents = []
        for file in files_response:
            if not isinstance(file, dict):
                continue
                
            file_name = file.get('name', '')
            if not file_name.endswith('.pdf'):
                continue
            
            parts = file_name.split('_', 1)
            doc_id = parts[0] if len(parts) > 1 else file_name.replace('.pdf', '')
            original_name = parts[1] if len(parts) > 1 else file_name
            
            file_path = f"{store_prefix}{file_name}"
            file_url = supabase.storage.from_(BUCKET_NAME).get_public_url(file_path)
            
            if doc_id in documents_db:
                doc_record = documents_db[doc_id]
            else:
                doc_record = {
                    "id": doc_id,
                    "store_id": store_id,
                    "file_name": original_name,
                    "file_url": file_url,
                    "document_type": "policy",
                    "file_size": file.get('metadata', {}).get('size', 0) or 0,
                    "status": "indexed",
                    "uploaded_at": file.get('created_at', file.get('updated_at', datetime.utcnow().isoformat())),
                    "indexed_at": file.get('updated_at', None)
                }
            
            documents.append(doc_record)
        
        if document_type:
            documents = [
                doc for doc in documents
                if doc["document_type"] == document_type
            ]
        
        documents.sort(
            key=lambda x: x.get("uploaded_at", ""),
            reverse=True
        )
        
        print(f"✓ Found {len(documents)} documents for this store")
        
        return {
            "success": True,
            "count": len(documents),
            "documents": documents
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stores/{store_id}/documents/{document_id}")
async def get_document_info(store_id: str, document_id: str):
    """
    Get information about a specific document
    
    Args:
        store_id: Store identifier
        document_id: Document identifier
        
    Returns:
        Document record
    """
    try:
        if document_id not in documents_db:
            raise HTTPException(status_code=404, detail="Document not found")
        
        doc = documents_db[document_id]
        
        if doc["store_id"] != store_id:
            raise HTTPException(status_code=403, detail="Access denied")
        
        return {
            "success": True,
            "document": doc
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stores/{store_id}/documents/{document_id}/view")
async def view_document(store_id: str, document_id: str):
    """
    View/download a document file from Supabase Storage
    
    Args:
        store_id: Store identifier
        document_id: Document identifier
        
    Returns:
        Redirect to Supabase public URL
    """
    try:
        if document_id not in documents_db:
            raise HTTPException(status_code=404, detail="Document not found")
        
        doc = documents_db[document_id]
        
        if doc["store_id"] != store_id:
            raise HTTPException(status_code=403, detail="Access denied")
        
        return RedirectResponse(url=doc["file_url"])
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/stores/{store_id}/documents/{document_id}")
async def delete_document(store_id: str, document_id: str):
    """
    Delete a document from Supabase Storage and its embeddings
    
    Args:
        store_id: Store identifier
        document_id: Document identifier
        
    Returns:
        Success status
    """
    try:
        if document_id not in documents_db:
            raise HTTPException(status_code=404, detail="Document not found")
        
        doc = documents_db[document_id]
        
        if doc["store_id"] != store_id:
            raise HTTPException(status_code=403, detail="Access denied")
        
        await document_processor.delete_document_embeddings(document_id, store_id)
        
        try:
            supabase.storage.from_(BUCKET_NAME).remove([doc["storage_path"]])
        except Exception as e:
            print(f"Warning: Failed to delete from storage: {e}")
        
        del documents_db[document_id]
        
        return {
            "success": True,
            "message": "Document deleted successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
