using Microsoft.AspNetCore.Mvc;
using backend_ecommerce.DTOs;
using backend_ecommerce.Interfaces;

namespace backend_ecommerce.Controllers
{
    /// <summary>
    /// API Controller for Product operations
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class ProductsController : ControllerBase
    {
      private readonly IProductService _productService;
 private readonly ILogger<ProductsController> _logger;

        public ProductsController(IProductService productService, ILogger<ProductsController> logger)
        {
      _productService = productService;
      _logger = logger;
        }

        /// <summary>
        /// Get all products
  /// </summary>
    [HttpGet]
        public async Task<ActionResult<IEnumerable<ProductDto>>> GetProducts()
    {
     var products = await _productService.GetAllProductsAsync();
       return Ok(products);
   }

        /// <summary>
        /// Get a specific product by ID
    /// </summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<ProductDto>> GetProduct(int id)
        {
 var product = await _productService.GetProductByIdAsync(id);
    
         if (product == null)
         {
     return NotFound();
            }

          return Ok(product);
        }

        /// <summary>
        /// Create a new product
        /// </summary>
        [HttpPost]
      public async Task<ActionResult<ProductDto>> CreateProduct(CreateProductDto productDto)
        {
            var product = await _productService.CreateProductAsync(productDto);
            return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, product);
        }

  /// <summary>
      /// Update an existing product
        /// </summary>
        [HttpPut("{id}")]
   public async Task<ActionResult<ProductDto>> UpdateProduct(int id, UpdateProductDto productDto)
   {
 var product = await _productService.UpdateProductAsync(id, productDto);
         
            if (product == null)
     {
     return NotFound();
            }

            return Ok(product);
        }

        /// <summary>
        /// Delete a product
        /// </summary>
        [HttpDelete("{id}")]
      public async Task<IActionResult> DeleteProduct(int id)
     {
            var result = await _productService.DeleteProductAsync(id);
       
   if (!result)
 {
           return NotFound();
      }

    return NoContent();
    }
    }
}
