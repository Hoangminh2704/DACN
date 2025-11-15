using backend_ecommerce.Interfaces;
using backend_ecommerce.Models;

namespace backend_ecommerce.Repositories
{
    /// <summary>
    /// Repository for Product data access
    /// In-memory implementation - replace with Entity Framework Core or other data access technology
    /// </summary>
    public class ProductRepository : IProductRepository
    {
        private readonly List<Product> _products = new();
   private int _nextId = 1;

   public Task<IEnumerable<Product>> GetAllAsync()
        {
         return Task.FromResult<IEnumerable<Product>>(_products);
        }

        public Task<Product?> GetByIdAsync(int id)
{
            var product = _products.FirstOrDefault(p => p.Id == id);
            return Task.FromResult(product);
        }

  public Task<Product> AddAsync(Product product)
    {
            product.Id = _nextId++;
   _products.Add(product);
    return Task.FromResult(product);
        }

    public Task<Product?> UpdateAsync(Product product)
        {
            var existingProduct = _products.FirstOrDefault(p => p.Id == product.Id);
            if (existingProduct == null)
      return Task.FromResult<Product?>(null);

      var index = _products.IndexOf(existingProduct);
  _products[index] = product;
    return Task.FromResult<Product?>(product);
        }

        public Task<bool> DeleteAsync(int id)
        {
 var product = _products.FirstOrDefault(p => p.Id == id);
            if (product == null)
         return Task.FromResult(false);

        _products.Remove(product);
       return Task.FromResult(true);
        }

        public Task<bool> ExistsAsync(int id)
        {
            return Task.FromResult(_products.Any(p => p.Id == id));
        }
    }
}
