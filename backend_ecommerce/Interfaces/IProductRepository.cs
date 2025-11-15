using backend_ecommerce.Models;

namespace backend_ecommerce.Interfaces
{
    /// <summary>
    /// Interface for Product repository data access
    /// </summary>
    public interface IProductRepository
    {
   Task<IEnumerable<Product>> GetAllAsync();
        Task<Product?> GetByIdAsync(int id);
        Task<Product> AddAsync(Product product);
        Task<Product?> UpdateAsync(Product product);
 Task<bool> DeleteAsync(int id);
        Task<bool> ExistsAsync(int id);
    }
}
