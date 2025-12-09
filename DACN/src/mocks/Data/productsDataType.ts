// Specs chi tiết cho mọi loại sản phẩm
export type ProductSpecs = {
  cpu: string;
  gpu: string;
  ram: string;
  storage: string;

  screenSize: string;
  screenTech: string;
  resolution: string;

  battery: string;
  os: string;

  sim: string;
  network: string;

  rearCamera: string;
  frontCamera: string;

  charging: string;

  capacity: string;
  power: string;
  length: string;

  inputPort: string;
  outputPort: string;

  material: string;
  compatibility: string;
  connection: string;

  weight: string;
  dimensions: string;

  // giữ nguyên map "Thông số kỹ thuật" thô từ crawler
  raw: Record<string, string | Record<string, string>>;
};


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

  // 👇 thêm specs vào đây
  specs: ProductSpecs;  // hoặc specs?: ProductSpecs nếu muốn cho phép thiếu
};