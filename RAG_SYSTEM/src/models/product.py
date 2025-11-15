from typing import Dict, Any, Optional
from dataclasses import dataclass

@dataclass
class ProductSchema:
    id: int
    productType: str
    productName: str
    imageUrl: str
    price: float
    state: str
    order: int
    type: str
    brand: str
    size: list[str]
    color: list[str]
    quantity: int
    rating: Dict[str, Any]
    oldPrice: float
    discount: Optional[str] = None
    description: Optional[str] = None