export type ProductDataType = {
  id: number;
  productType: string; 
  category: string;      
  productName: string;
  imageUrl: string;   
  imageUrls: string[]; 
  price: number;
  state: string;      
  order: number;
  type: string;          
  brand: string;
  size: string[]; 
  color: string[];
  versions: string[];    
  quantity: number;
  rating: {
    rate: number;
    count: number;
  };
  oldPrice: number;
  description: string;
  link: string;
};

