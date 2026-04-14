import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * Controller responsible for handling all product-related HTTP requests.
 *
 * Every endpoint in this controller is protected by JWT authentication,
 * so clients must include a valid Bearer token in the Authorization header.
 *
 * Base route: `/products`
 */
@ApiTags('Productos')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /**
   * Creates a new product in the catalog.
   *
   * Validates the incoming payload through {@link CreateProductDto} (nombre, precio,
   * and categoria are required; descripcion is optional).
   *
   * @param createProductDto - The product data to persist.
   * @returns The newly created product document, including its generated `_id`.
   */
  @Post()
  @ApiOperation({ summary: 'Crear un nuevo producto' })
  @ApiResponse({ status: 201, description: 'Producto creado exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  /**
   * Retrieves a paginated list of products with optional filtering and search.
   *
   * Supports:
   * - **Pagination**: controlled via `page` (default 1) and `limit` (default 10).
   * - **Category filter**: case-insensitive partial match on the `categoria` field.
   * - **Search**: case-insensitive partial match across `nombre` and `descripcion`.
   *
   * Results are sorted by creation date in descending order (newest first).
   *
   * @param page      - The page number to retrieve (defaults to 1).
   * @param limit     - The maximum number of products per page (defaults to 10).
   * @param categoria - Optional category string to filter by.
   * @param search    - Optional search term matched against nombre and descripcion.
   * @returns An object containing the `productos` array, `total` count, current `page`, and `totalPages`.
   */
  @Get()
  @ApiOperation({ summary: 'Obtener todos los productos con paginación' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número de página',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Productos por página',
  })
  @ApiQuery({
    name: 'categoria',
    required: false,
    type: String,
    description: 'Filtrar por categoría',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Buscar por nombre o descripción',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de productos obtenida exitosamente',
  })
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('categoria') categoria?: string,
    @Query('search') search?: string,
  ) {
    return this.productsService.findAll(page, limit, categoria, search);
  }

  /**
   * Returns the list of distinct product categories currently stored in the catalog.
   *
   * Useful for populating category filter dropdowns on the client side.
   *
   * @returns An array of unique category name strings.
   */
  @Get('categories')
  @ApiOperation({ summary: 'Obtener todas las categorías disponibles' })
  @ApiResponse({
    status: 200,
    description: 'Lista de categorías obtenida exitosamente',
  })
  getCategories() {
    return this.productsService.getCategories();
  }

  /**
   * Retrieves a single product by its MongoDB ObjectId.
   *
   * @param id - The MongoDB ObjectId of the product.
   * @returns The matching product document.
   * @throws {NotFoundException} If the id is not a valid ObjectId or no product is found.
   */
  @Get(':id')
  @ApiOperation({ summary: 'Obtener un producto por ID' })
  @ApiParam({ name: 'id', description: 'ID del producto' })
  @ApiResponse({ status: 200, description: 'Producto encontrado' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  /**
   * Partially updates an existing product.
   *
   * Only the fields present in the request body are updated; omitted fields
   * remain unchanged. Validation rules from {@link UpdateProductDto} apply.
   *
   * @param id               - The MongoDB ObjectId of the product to update.
   * @param updateProductDto - An object with the fields to update.
   * @returns The updated product document (after applying the changes).
   * @throws {NotFoundException} If the id is invalid or the product does not exist.
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un producto' })
  @ApiParam({ name: 'id', description: 'ID del producto a actualizar' })
  @ApiResponse({
    status: 200,
    description: 'Producto actualizado exitosamente',
  })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  /**
   * Permanently deletes a product from the catalog.
   *
   * @param id - The MongoDB ObjectId of the product to delete.
   * @returns A confirmation object with a `message` field on success.
   * @throws {NotFoundException} If the id is invalid or the product does not exist.
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un producto' })
  @ApiParam({ name: 'id', description: 'ID del producto a eliminar' })
  @ApiResponse({ status: 200, description: 'Producto eliminado exitosamente' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado' })
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
