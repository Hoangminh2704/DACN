"""Sync service for automatic indexing jobs."""
import asyncio
from typing import Dict, Any, Optional
from datetime import datetime
import uuid

from services.vector_service import vector_service
from services.pdf_service import pdf_processor
from services.realtime_service import realtime_service
from models.schemas import IndexingJob, IndexStatus, SourceType


class SyncService:
    """Service để sync dữ liệu giữa database và vector store"""
    
    def __init__(self):
        self.jobs: Dict[str, IndexingJob] = {}
    
    async def sync_product(
        self,
        merchant_id: str,
        product_id: str,
        action: str,
        product_data: Optional[Dict[str, Any]] = None
    ) -> str:
        job_id = f"job_{uuid.uuid4().hex[:12]}"
        job = IndexingJob(
            id=job_id,
            merchant_id=merchant_id,
            source_type=SourceType.PRODUCT,
            source_id=product_id,
            action=action,
            status=IndexStatus.PENDING
        )
        self.jobs[job_id] = job
        
        asyncio.create_task(self._process_product_job(job, product_data))
        
        return job_id
    
    async def _process_product_job(
        self,
        job: IndexingJob,
        product_data: Optional[Dict[str, Any]]
    ):
        try:
            job.status = IndexStatus.PROCESSING
            
            if job.action in ["add", "update"]:
                if not product_data:
                    print("⚠️  product_data missing, fetching from DB...")
                    product_data = realtime_service.get_product_full_data(
                        merchant_id=job.merchant_id,
                        product_id=job.source_id
                    )
                    if not product_data:
                        raise ValueError("product_data is required for add/update")
                
                success = vector_service.index_product(
                    merchant_id=job.merchant_id,
                    product_id=job.source_id,
                    product_data=product_data
                )
                
                if not success:
                    raise Exception("Failed to index product")
                
            elif job.action == "delete":
                success = vector_service.delete_vectors_by_source(
                    merchant_id=job.merchant_id,
                    source_type="PRODUCT",
                    source_id=job.source_id
                )
                
                if not success:
                    raise Exception("Failed to delete product vectors")
            
            else:
                raise ValueError(f"Unknown action: {job.action}")
            
            job.status = IndexStatus.COMPLETED
            job.completed_at = datetime.utcnow()
            print(f"✅ Job {job.id} completed: {job.action} product {job.source_id}")
            
        except Exception as e:
            job.status = IndexStatus.FAILED
            job.error_message = str(e)
            job.completed_at = datetime.utcnow()
            print(f"❌ Job {job.id} failed: {e}")
            
            if job.retry_count < 3:
                job.retry_count += 1
                job.status = IndexStatus.PENDING
                print(f"🔄 Retrying job {job.id} (attempt {job.retry_count})")
                await asyncio.sleep(5)
                await self._process_product_job(job, None)
    
    async def sync_policy(
        self,
        merchant_id: str,
        policy_id: str,
        action: str,
        policy_data: Optional[Dict[str, Any]] = None
    ) -> str:
        job_id = f"job_{uuid.uuid4().hex[:12]}"
        job = IndexingJob(
            id=job_id,
            merchant_id=merchant_id,
            source_type=SourceType.POLICY_PDF,
            source_id=policy_id,
            action=action,
            status=IndexStatus.PENDING
        )
        self.jobs[job_id] = job
        
        asyncio.create_task(self._process_policy_job(job, policy_data))
        
        return job_id
    
    async def _process_policy_job(
        self,
        job: IndexingJob,
        policy_data: Optional[Dict[str, Any]]
    ):
        try:
            job.status = IndexStatus.PROCESSING
            
            if job.action in ["add", "update"]:
                if not policy_data:
                    raise ValueError("policy_data is required for add/update")
                
                required_fields = ["file_path", "policy_type", "title"]
                for field in required_fields:
                    if field not in policy_data:
                        raise ValueError(f"Missing required field: {field}")
                
                result = pdf_processor.process_pdf(
                    file_path=policy_data["file_path"],
                    merchant_id=job.merchant_id,
                    policy_id=job.source_id,
                    policy_type=policy_data["policy_type"],
                    title=policy_data["title"]
                )
                
                success = vector_service.index_policy_chunks(
                    merchant_id=job.merchant_id,
                    policy_id=job.source_id,
                    chunks=result["chunks"],
                    base_metadata=result["base_metadata"]
                )
                
                if not success:
                    raise Exception("Failed to index policy chunks")
                
                job.metadata["checksum"] = result["checksum"]
                job.metadata["chunk_count"] = result["chunk_count"]
                
            elif job.action == "delete":
                success = vector_service.delete_vectors_by_source(
                    merchant_id=job.merchant_id,
                    source_type="POLICY_PDF",
                    source_id=job.source_id
                )
                
                if not success:
                    raise Exception("Failed to delete policy vectors")
            
            else:
                raise ValueError(f"Unknown action: {job.action}")
            
            job.status = IndexStatus.COMPLETED
            job.completed_at = datetime.utcnow()
            print(f"✅ Job {job.id} completed: {job.action} policy {job.source_id}")
            
        except Exception as e:
            job.status = IndexStatus.FAILED
            job.error_message = str(e)
            job.completed_at = datetime.utcnow()
            print(f"❌ Job {job.id} failed: {e}")
            
            if job.retry_count < 3:
                job.retry_count += 1
                job.status = IndexStatus.PENDING
                print(f"🔄 Retrying job {job.id} (attempt {job.retry_count})")
                await asyncio.sleep(5)
                await self._process_policy_job(job, policy_data)
    
    def get_job_status(self, job_id: str) -> Optional[IndexingJob]:
        """Get job status by ID."""
        return self.jobs.get(job_id)
    
    async def bulk_sync_merchant(
        self,
        merchant_id: str,
        products: list[Dict[str, Any]],
        policies: list[Dict[str, Any]]
    ) -> Dict[str, list[str]]:
        """Bulk sync toàn bộ dữ liệu của một merchant."""
        job_ids = {
            "product_jobs": [],
            "policy_jobs": []
        }
        
        print(f"🗑️  Deleting existing data for merchant {merchant_id}")
        vector_service.delete_all_merchant_data(merchant_id)
        
        for product in products:
            job_id = await self.sync_product(
                merchant_id=merchant_id,
                product_id=str(product.get("id")),
                action="add",
                product_data=product
            )
            job_ids["product_jobs"].append(job_id)
        
        for policy in policies:
            job_id = await self.sync_policy(
                merchant_id=merchant_id,
                policy_id=policy.get("id"),
                action="add",
                policy_data=policy
            )
            job_ids["policy_jobs"].append(job_id)
        
        print(f"✅ Bulk sync initiated for merchant {merchant_id}")
        print(f"   Products: {len(job_ids['product_jobs'])} jobs")
        print(f"   Policies: {len(job_ids['policy_jobs'])} jobs")
        
        return job_ids


sync_service = SyncService()
