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


class PDFProcessor:
    """Xử lý PDF files: extract text, chunk, và prepare cho embedding"""

    def __init__(
        self,
        chunk_size: int = 1000,
        chunk_overlap: int = 200
    ):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def split_text(self, text: str) -> List[str]:
        """Tách text thành chunks đơn giản."""
        if not text:
            return []
        chunks = []
        start = 0
        while start < len(text):
            end = start + self.chunk_size
            chunk = text[start:end]
            chunks.append(chunk)
            start = end - self.chunk_overlap
        return chunks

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
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text.strip()
        except Exception as e:
            raise ValueError(f"Không thể đọc PDF: {str(e)}")

    def process_pdf(
        self,
        file_path: str,
        merchant_id: str = None,
        policy_id: str = None,
        policy_type: str = None,
        title: str = None
    ) -> Dict[str, Any]:
        """
        Xử lý PDF hoàn chỉnh: đọc, cắt chunks, tính checksum

        Args:
            file_path: Đường dẫn đến PDF file
            store_id: ID của cửa hàng (tùy chọn)

        Returns:
            Dict chứa chunks và metadata
        """
        checksum = self.calculate_checksum(file_path)
        text = self.extract_text_from_pdf(file_path)
        chunks = self.split_text(text)

        base_metadata = {
            "policy_type": policy_type,
            "title": title,
            "file_path": file_path
        }

        return {
            "chunks": chunks,
            "checksum": checksum,
            "chunk_count": len(chunks),
            "merchant_id": merchant_id,
            "policy_id": policy_id,
            "base_metadata": base_metadata,
            "file_path": file_path,
            "processed_at": datetime.now().isoformat()
        }

    def get_text_preview(self, text: str, max_length: int = 200) -> str:
        """Trả về preview của text"""
        if len(text) <= max_length:
            return text
        return text[:max_length] + "..."


pdf_processor = PDFProcessor()
