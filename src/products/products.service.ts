import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

/**
 * Service that encapsulates all business logic for product CRUD operations.
 *
 * Communicates with MongoDB through the Mongoose {@link ProductDocument} model
 * and is consumed exclusively by {@link ProductsController}.
 */
@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}

  /**
   * Persists a new product document in the database.
   *
   * @param createProductDto - Validated DTO containing the product fields.
   * @returns The saved product document (includes the generated `_id` and timestamps).
   */
  async create(createProductDto: CreateProductDto): Promise<Product> {
    const createdProduct = new this.productModel(createProductDto);
    return createdProduct.save();
  }

  /**
   * Fetches a paginated, optionally filtered list of products.
   *
   * Query building:
   * 1. If `categoria` is provided, a case-insensitive regex filter is applied.
   * 2. If `search` is provided, an `$or` query matches the term against
   *    both `nombre` and `descripcion` (case-insensitive).
   *
   * Results are always sorted by `createdAt` descending (newest first).
   *
   * @param page      - 1-based page index (defaults to 1).
   * @param limit     - Maximum items per page (defaults to 10).
   * @param categoria - Optional category filter (case-insensitive partial match).
   * @param search    - Optional search term for nombre / descripcion fields.
   * @returns A paginated response with `productos`, `total`, `page`, and `totalPages`.
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    categoria?: string,
    search?: string,
  ): Promise<{
    productos: Product[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const query: any = {};

    // Case-insensitive partial match on the categoria field
    if (categoria) {
      query.categoria = { $regex: categoria, $options: 'i' };
    }

    // Full-text-like search across nombre and descripcion using $or with regex
    if (search) {
      query.$or = [
        { nombre: { $regex: search, $options: 'i' } },
        { descripcion: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await this.productModel.countDocuments(query);
    const productos = await this.productModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    return {
      productos,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves a single product by its MongoDB ObjectId.
   *
   * Validates the provided `id` format before querying to avoid Mongoose cast errors.
   *
   * @param id - The MongoDB ObjectId string of the product.
   * @returns The matching product document.
   * @throws {NotFoundException} When `id` is not a valid ObjectId or no document matches.
   */
  async findOne(id: string): Promise<Product> {
    if (!isValidObjectId(id)) {
      throw new NotFoundException('ID de producto no válido');
    }

    const product = await this.productModel.findById(id).exec();
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    return product;
  }

  /**
   * Applies a partial update to an existing product.
   *
   * Uses Mongoose `findByIdAndUpdate` with `{ new: true }` so the returned
   * document reflects the applied changes. Only the fields present in
   * `updateProductDto` are modified; all other fields remain untouched.
   *
   * @param id               - The MongoDB ObjectId string of the product to update.
   * @param updateProductDto - DTO containing only the fields to change.
   * @returns The updated product document.
   * @throws {NotFoundException} When `id` is invalid or the product does not exist.
   */
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    if (!isValidObjectId(id)) {
      throw new NotFoundException('ID de producto no válido');
    }

    const updatedProduct = await this.productModel
      .findByIdAndUpdate(id, updateProductDto, { new: true })
      .exec();

    if (!updatedProduct) {
      throw new NotFoundException('Producto no encontrado');
    }
    return updatedProduct;
  }

  /**
   * Permanently removes a product from the database.
   *
   * @param id - The MongoDB ObjectId string of the product to delete.
   * @returns A confirmation object: `{ message: 'Producto eliminado exitosamente' }`.
   * @throws {NotFoundException} When `id` is invalid or the product does not exist.
   */
  async remove(id: string): Promise<{ message: string }> {
    if (!isValidObjectId(id)) {
      throw new NotFoundException('ID de producto no válido');
    }

    const deletedProduct = await this.productModel.findByIdAndDelete(id).exec();
    if (!deletedProduct) {
      throw new NotFoundException('Producto no encontrado');
    }

    return { message: 'Producto eliminado exitosamente' };
  }

  /**
   * Returns every distinct category value currently stored across all products.
   *
   * Delegates to Mongoose `distinct()` on the `categoria` field, which returns
   * a deduplicated array directly from MongoDB.
   *
   * @returns An array of unique category name strings.
   */
  async getCategories(): Promise<string[]> {
    return this.productModel.distinct('categoria').exec();
  }
}
