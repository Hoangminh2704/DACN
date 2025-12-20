"""
PDF processing service - Extract, chunk, and embed PDF documents
"""
import os
import hashlib
from typing import List, Dict, Any
from datetime import datetime
from pathlib import Path

try:
    from PyPDF2 import PdfReader
except ImportError:
    print("⚠️  PyPDF2 not installed. Install: pip install PyPDF2")
    PdfReader = None

from langchain.text_splitter import RecursiveCharacterTextSplitter


class PDFProcessor:
    """Xử lý PDF files: extract text, chunk, và prepare cho embedding"""
    
    def __init__(
        self,
        chunk_size: int = 1000,
        chunk_overlap: int = 200
    ):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
        )
    
    def calculate_checksum(self, file_path: str) -> str:
        """
        Tính MD5 checksum của file để detect changes
        
        Args:
            file_path: Đường dẫn đến file
            
        Returns:
            MD5 hash string
        """
        md5_hash = hashlib.md5()
        with open(file_path, "rb") as f:
            # Read in chunks để handle large files
            for chunk in iter(lambda: f.read(4096), b""):
                md5_hash.update(chunk)
        return md5_hash.hexdigest()
    
    def extract_text_from_pdf(self, file_path: str) -> str:
        """
        Extract text từ PDF file
        
        Args:
            file_path: Đường dẫn đến PDF file
            
        Returns:
            Extracted text
            
        Raises:
            ValueError: Nếu không thể đọc PDF
        """
        if not PdfReader:
            raise ImportError("PyPDF2 is required. Install: pip install PyPDF2")
        
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        try:
            reader = PdfReader(file_path)
            text_parts = []
            
            for page_num, page in enumerate(reader.pages, 1):
                text = page.extract_text()
                if text.strip():
                    text_parts.append(f"[Page {page_num}]\n{text}")
            
            full_text = "\n\n".join(text_parts)
            
            if not full_text.strip():
                raise ValueError("No text extracted from PDF")
            
            return full_text
        
        except Exception as e:
            raise ValueError(f"Failed to extract text from PDF: {str(e)}")
    
    def chunk_text(self, text: str) -> List[str]:
        """
        Chia text thành chunks
        
        Args:
            text: Full text
            
        Returns:
            List of text chunks
        """
        if not text.strip():
            return []
        
        chunks = self.text_splitter.split_text(text)
        return chunks
    
    def process_pdf(
        self,
        file_path: str,
        merchant_id: str,
        policy_id: str,
        policy_type: str,
        title: str
    ) -> Dict[str, Any]:
        """
        Process PDF: extract, chunk, và prepare metadata
        
        Args:
            file_path: Đường dẫn đến PDF
            merchant_id: Merchant ID
            policy_id: Policy ID
            policy_type: Loại policy (return, warranty, etc.)
            title: Tiêu đề policy
            
        Returns:
            Dict chứa:
                - checksum: File checksum
                - chunks: List of text chunks
                - metadata: Metadata template cho mỗi chunk
        """
        # Calculate checksum
        checksum = self.calculate_checksum(file_path)
        
        # Extract text
        text = self.extract_text_from_pdf(file_path)
        
        # Chunk text
        chunks = self.chunk_text(text)
        
        # Prepare metadata template
        base_metadata = {
            "merchant_id": merchant_id,
            "source_type": "POLICY_PDF",
            "source_id": policy_id,
            "policy_type": policy_type,
            "title": title,
            "file_path": file_path,
            "checksum": checksum,
            "updated_at": datetime.utcnow().isoformat()
        }
        
        return {
            "checksum": checksum,
            "chunks": chunks,
            "base_metadata": base_metadata,
            "chunk_count": len(chunks)
        }


# Singleton instance
pdf_processor = PDFProcessor()


if __name__ == "__main__":
    # Test
    print("PDF Processor ready")
    print(f"Chunk size: {pdf_processor.chunk_size}")
    print(f"Chunk overlap: {pdf_processor.chunk_overlap}")
