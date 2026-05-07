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

# Supabase client
supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

# Supabase Storage bucket
BUCKET_NAME = "store-documents"  # Create this bucket in Supabase Dashboard

# Allowed file types
ALLOWED_EXTENSIONS = {".pdf"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


class DocumentRecord(BaseModel):
    id: str
    store_id: str
    file_name: str
    file_url: str  # Supabase public URL
    document_type: str
    file_size: int
    status: str
    uploaded_at: str
    indexed_at: Optional[str] = None


# In-memory storage (replace with Supabase table in production)
documents_db = {}


def get_storage_path(store_id: str, filename: str) -> str:
    """Get Supabase storage path for file"""
    return f"store-{store_id}/documents/{filename}"


def validate_pdf(file: UploadFile) -> None:
    """Validate uploaded file"""
    # Check extension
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
        # Download file temporarily for processing
        import tempfile
        import requests
        
        response = requests.get(file_url)
        
        # Create temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
            tmp_file.write(response.content)
            tmp_path = tmp_file.name
        
        # Process PDF
        result = await document_processor.process_pdf(
            file_path=tmp_path,
            store_id=store_id,
            document_id=document_id,
            document_type=document_type,
            file_name=file_name
        )
        
        # Clean up temp file
        import os
        os.unlink(tmp_path)
        
        # Update status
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
        # Validate file
        validate_pdf(file)
        
        # Read file content
        content = await file.read()
        file_size = len(content)
        
        # Check file size
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size is {MAX_FILE_SIZE / 1024 / 1024}MB"
            )
        
        # Generate unique document ID
        document_id = str(uuid.uuid4())
        
        # Create safe filename
        original_name = file.filename
        safe_filename = f"{document_id}_{original_name}"
        storage_path = get_storage_path(store_id, safe_filename)
        
        # Upload to Supabase Storage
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
        
        # Get public URL
        file_url = supabase.storage.from_(BUCKET_NAME).get_public_url(storage_path)
        
        # Create document record
        doc_record = {
            "id": document_id,
            "store_id": store_id,
            "file_name": original_name,
            "file_url": file_url,  # Public URL
            "storage_path": storage_path,  # Internal path for deletion
            "document_type": document_type,
            "file_size": file_size,
            "status": "processing",
            "uploaded_at": datetime.utcnow().isoformat(),
            "indexed_at": None
        }
        
        documents_db[document_id] = doc_record
        
        # Process in background (download from URL for processing)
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
        
        # List files from Supabase Storage
        store_prefix = f"store-{store_id}/documents/"
        
        try:
            files_response = supabase.storage.from_(BUCKET_NAME).list(f"store-{store_id}/documents")
            print(f"📊 Supabase response: {files_response}")
        except Exception as e:
            print(f"⚠️ Supabase list error: {str(e)}")
            files_response = []
        
        # Convert Supabase files to our document format
        documents = []
        for file in files_response:
            if not isinstance(file, dict):
                continue
                
            file_name = file.get('name', '')
            if not file_name.endswith('.pdf'):
                continue
            
            # Extract document ID from filename (format: {uuid}_{original_name}.pdf)
            parts = file_name.split('_', 1)
            doc_id = parts[0] if len(parts) > 1 else file_name.replace('.pdf', '')
            original_name = parts[1] if len(parts) > 1 else file_name
            
            # Build file URL
            file_path = f"{store_prefix}{file_name}"
            file_url = supabase.storage.from_(BUCKET_NAME).get_public_url(file_path)
            
            # Get metadata from in-memory cache or create basic record
            if doc_id in documents_db:
                doc_record = documents_db[doc_id]
            else:
                # Create basic record from Supabase data
                doc_record = {
                    "id": doc_id,
                    "store_id": store_id,
                    "file_name": original_name,
                    "file_url": file_url,
                    "document_type": "policy",  # default
                    "file_size": file.get('metadata', {}).get('size', 0) or 0,
                    "status": "indexed",  # assume indexed if exists in storage
                    "uploaded_at": file.get('created_at', file.get('updated_at', datetime.utcnow().isoformat())),
                    "indexed_at": file.get('updated_at', None)
                }
            
            documents.append(doc_record)
        
        # Filter by type if specified
        if document_type:
            documents = [
                doc for doc in documents
                if doc["document_type"] == document_type
            ]
        
        # Sort by upload date (newest first)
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
        
        # Verify store ownership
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
        
        # Verify store ownership
        if doc["store_id"] != store_id:
            raise HTTPException(status_code=403, detail="Access denied")
        
        # Redirect to Supabase public URL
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
        
        # Verify store ownership
        if doc["store_id"] != store_id:
            raise HTTPException(status_code=403, detail="Access denied")
        
        # Delete embeddings from vector DB
        await document_processor.delete_document_embeddings(document_id, store_id)
        
        # Delete from Supabase Storage
        try:
            supabase.storage.from_(BUCKET_NAME).remove([doc["storage_path"]])
        except Exception as e:
            print(f"Warning: Failed to delete from storage: {e}")
        
        # Remove from database
        del documents_db[document_id]
        
        return {
            "success": True,
            "message": "Document deleted successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
