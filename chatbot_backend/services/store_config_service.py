"""
Store Config Service - Lấy cấu hình AI từ Store
"""
import os
import httpx
from typing import Optional, Dict, Any
from functools import lru_cache
import time

# Backend API URL
BACKEND_API_URL = os.getenv("BACKEND_API_URL", "http://localhost:4000")

# Cache timeout (5 minutes)
CACHE_TIMEOUT = 300

# In-memory cache với timestamp
_config_cache: Dict[str, tuple] = {}  # {store_id: (config, timestamp)}


async def get_store_ai_config(store_id: str) -> Dict[str, Any]:
    """
    Lấy AI config từ store
    
    Returns dict với:
    - persona: string - personality/role của AI
    - welcomeMessage: string - câu chào mừng
    - additionalInstructions: string - hướng dẫn thêm
    """
    global _config_cache
    
    # Check cache
    if store_id in _config_cache:
        cached_config, cached_time = _config_cache[store_id]
        if time.time() - cached_time < CACHE_TIMEOUT:
            print(f"📋 Using cached AI config for store {store_id}")
            return cached_config
    
    # Fetch from backend API
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_API_URL}/api/store/{store_id}/ai-config",
                timeout=5.0
            )
            
            if response.status_code == 200:
                response_data = response.json()
                ai_config = response_data.get("data") or {}
                
                # Cache the result
                _config_cache[store_id] = (ai_config, time.time())
                print(f"✅ Fetched AI config for store {store_id}: {ai_config}")
                return ai_config
            else:
                print(f"⚠️ Failed to fetch store {store_id}: {response.status_code}")
                return {}
                
    except Exception as e:
        print(f"❌ Error fetching AI config for store {store_id}: {e}")
        return {}


def clear_config_cache(store_id: Optional[str] = None):
    """Clear cache for a store or all stores"""
    global _config_cache
    if store_id:
        _config_cache.pop(store_id, None)
        print(f"🗑️ Cleared AI config cache for store {store_id}")
    else:
        _config_cache.clear()
        print("🗑️ Cleared all AI config cache")


def build_custom_system_prompt(base_prompt: str, ai_config: Dict[str, Any]) -> str:
    """
    Build custom system prompt từ base prompt + ai_config
    
    Args:
        base_prompt: System prompt mặc định
        ai_config: Config từ store {persona, welcomeMessage, additionalInstructions}
    
    Returns:
        Customized system prompt
    """
    if not ai_config:
        return base_prompt
    
    persona = ai_config.get("persona", "").strip()
    welcome_message = ai_config.get("welcomeMessage", "").strip()
    additional = ai_config.get("additionalInstructions", "").strip()
    
    # Build custom header
    custom_header = ""
    
    if persona:
        custom_header += f"""
🎭 VAI TRÒ CỦA BẠN:
{persona}

"""
    
    if welcome_message:
        custom_header += f"""
👋 CÂU CHÀO MỪNG (dùng khi khách hàng chào hoặc bắt đầu chat):
"{welcome_message}"

"""
    
    if additional:
        custom_header += f"""
📝 HƯỚNG DẪN BỔ SUNG TỪ CHỦ SHOP:
{additional}

"""
    
    if custom_header:
        # Insert custom header after first line of base prompt
        lines = base_prompt.split('\n', 1)
        if len(lines) > 1:
            return lines[0] + "\n" + custom_header + lines[1]
        return custom_header + base_prompt
    
    return base_prompt
