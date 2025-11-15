# Backend E-Commerce API

## Project Structure

This project follows a clean MVC/Layered Architecture pattern with clear separation of concerns.

```
backend_ecommerce/
??? Controllers/          # API endpoints and request handling
?   ??? ProductsController.cs
??? Services/            # Business logic layer
?   ??? ProductService.cs
??? Repositories/   # Data access layer
?   ??? ProductRepository.cs
??? Models/  # Domain entities/models
?   ??? Product.cs
??? DTOs/      # Data Transfer Objects
?   ??? ProductDto.cs
??? Interfaces/  # Interface contracts
?   ??? IProductService.cs
?   ??? IProductRepository.cs
??? Middleware/     # Custom middleware
?   ??? ExceptionHandlingMiddleware.cs
??? Helpers/     # Utility classes
?   ??? ApiResponse.cs
??? Program.cs       # Application entry point
```

## Architecture Layers

### 1. **Controllers** (`/Controllers`)
- Handle HTTP requests and responses
- Validate input and route to appropriate services
- Return appropriate HTTP status codes
- Example: `ProductsController.cs`

### 2. **Services** (`/Services`)
- Contain business logic
- Orchestrate operations between repositories
- Handle data transformation between models and DTOs
- Example: `ProductService.cs`

### 3. **Repositories** (`/Repositories`)
- Handle data persistence and retrieval
- Abstract data access logic
- Currently using in-memory storage (can be replaced with EF Core)
- Example: `ProductRepository.cs`

### 4. **Models** (`/Models`)
- Represent database entities
- Domain objects with all properties including audit fields
- Example: `Product.cs`

### 5. **DTOs** (`/DTOs`)
- Data Transfer Objects for API communication
- Separate models for different operations (Create, Update, Response)
- Prevent over-posting and control data exposure
- Example: `ProductDto.cs`, `CreateProductDto.cs`, `UpdateProductDto.cs`

### 6. **Interfaces** (`/Interfaces`)
- Define contracts for services and repositories
- Enable dependency injection and testability
- Example: `IProductService.cs`, `IProductRepository.cs`

### 7. **Middleware** (`/Middleware`)
- Custom middleware components
- Global exception handling
- Request/response processing
- Example: `ExceptionHandlingMiddleware.cs`

### 8. **Helpers** (`/Helpers`)
- Utility classes and helper methods
- Response wrappers
- Common functions
- Example: `ApiResponse.cs`

## API Endpoints

### Products
- `GET /api/products` - Get all products
- `GET /api/products/{id}` - Get a specific product
- `POST /api/products` - Create a new product
- `PUT /api/products/{id}` - Update an existing product
- `DELETE /api/products/{id}` - Delete a product

## Running the Application

```bash
dotnet run
```

Visit `https://localhost:{port}/swagger` to view the API documentation.

## Next Steps

### For a complete e-commerce solution, consider adding:

1. **Database Integration**
   - Add Entity Framework Core
   - Create DbContext and migrations
   - Configure connection strings

2. **Authentication & Authorization**
   - JWT authentication
   - User roles and permissions
   - Identity framework

3. **Additional Entities**
   - User/Customer models
   - Order management
   - Shopping cart
   - Payment processing
   - Categories

4. **Validation**
   - FluentValidation
   - Data annotations
   - Custom validators

5. **Logging**
   - Serilog or NLog
   - Application Insights

6. **Caching**
   - Redis or in-memory caching
   - Response caching

7. **Unit Tests**
   - xUnit or NUnit
   - Moq for mocking

## Adding New Features

To add a new entity (e.g., Category):

1. Create the model in `/Models/Category.cs`
2. Create DTOs in `/DTOs/CategoryDto.cs`
3. Create repository interface in `/Interfaces/ICategoryRepository.cs`
4. Implement repository in `/Repositories/CategoryRepository.cs`
5. Create service interface in `/Interfaces/ICategoryService.cs`
6. Implement service in `/Services/CategoryService.cs`
7. Create controller in `/Controllers/CategoriesController.cs`
8. Register services in `Program.cs`
