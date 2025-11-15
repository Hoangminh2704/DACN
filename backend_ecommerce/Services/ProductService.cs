using backend_ecommerce.DTOs;
using backend_ecommerce.Interfaces;
using backend_ecommerce.Models;

namespace backend_ecommerce.Services
{
    /// <summary>
    /// Service layer for Product business logic
    /// </summary>
    public class ProductService : IProductService
    {
        private readonly IProductRepository _productRepository;

        public ProductService(IProductRepository productRepository)
    {
  _productRepository = productRepository;
        }

        public async Task<IEnumerable<ProductDto>> GetAllProductsAsync()
   {
     var products = await _productRepository.GetAllAsync();
 return products.Select(p => MapToDto(p));
        }

        public async Task<ProductDto?> GetProductByIdAsync(int id)
        {
  var product = await _productRepository.GetByIdAsync(id);
         return product != null ? MapToDto(product) : null;
        }

     public async Task<ProductDto> CreateProductAsync(CreateProductDto productDto)
        {
          var product = new Product
            {
                Name = productDto.Name,
       Description = productDto.Description,
      Price = productDto.Price,
           StockQuantity = productDto.StockQuantity,
         CreatedAt = DateTime.UtcNow
            };

       var createdProduct = await _productRepository.AddAsync(product);
 return MapToDto(createdProduct);
  }

    public async Task<ProductDto?> UpdateProductAsync(int id, UpdateProductDto productDto)
        {
  var existingProduct = await _productRepository.GetByIdAsync(id);
      if (existingProduct == null)
 return null;

        if (productDto.Name != null)
                existingProduct.Name = productDto.Name;
      if (productDto.Description != null)
  existingProduct.Description = productDto.Description;
        if (productDto.Price.HasValue)
     existingProduct.Price = productDto.Price.Value;
  if (productDto.StockQuantity.HasValue)
     existingProduct.StockQuantity = productDto.StockQuantity.Value;

            existingProduct.UpdatedAt = DateTime.UtcNow;

         var updatedProduct = await _productRepository.UpdateAsync(existingProduct);
   return updatedProduct != null ? MapToDto(updatedProduct) : null;
 }

   public async Task<bool> DeleteProductAsync(int id)
        {
       return await _productRepository.DeleteAsync(id);
 }

        private static ProductDto MapToDto(Product product)
     {
      return new ProductDto
 {
           Id = product.Id,
       Name = product.Name,
    Description = product.Description,
  Price = product.Price,
         StockQuantity = product.StockQuantity
            };
        }
    }
}
