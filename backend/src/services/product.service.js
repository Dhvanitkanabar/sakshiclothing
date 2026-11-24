import ProductRepository from '../repositories/product.repository.js';
import CategoryRepository from '../repositories/category.repository.js';
import Product from '../models/Product.model.js';
import ApiError from '../utils/ApiError.js';
import { HTTP_STATUS, PRODUCT_STATUS } from '../constants/index.js';
import { createSafeRegex, escapeRegex } from '../utils/regexHelper.js';

class ProductService {
  async createProduct(data, userId) {
    // Robust slug generation that never collides in MongoDB
    let baseSlug = data.slug || (data.name ? data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : `prod-${Date.now()}`);
    let candidateSlug = baseSlug;
    let suffixCount = 1;
    while (await ProductRepository.slugExists(candidateSlug)) {
      candidateSlug = `${baseSlug}-${Date.now().toString(36).slice(-3)}${suffixCount > 1 ? `-${suffixCount}` : ''}`;
      suffixCount++;
      if (suffixCount > 15) {
        candidateSlug = `${baseSlug}-${Date.now()}`;
        break;
      }
    }
    data.slug = candidateSlug;

    if (data.subCategory) {
      const sub = await CategoryRepository.findById(data.subCategory);
      if (!sub) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Subcategory not found');
      }
      const parentId = sub.parentCategory?._id ? sub.parentCategory._id.toString() : sub.parentCategory?.toString();
      if (parentId && data.category && parentId !== data.category.toString()) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Subcategory does not belong to the selected Category');
      }
    }

    // Process and clean variants if provided
    if (data.variants && data.variants.length > 0) {
      data.variants = data.variants.map((v) => {
        const cleaned = { ...v };
        if (!cleaned.sku || !cleaned.sku.toString().trim()) {
          delete cleaned.sku;
        } else {
          cleaned.sku = cleaned.sku.toString().trim();
        }
        cleaned.price = Number(cleaned.price) || 0;
        cleaned.stock = Number(cleaned.stock) || 0;
        return cleaned;
      });

      // Check for duplicate SKUs in the request and existing in database
      const seenSkus = new Set();
      for (const v of data.variants) {
        if (v.sku) {
          const skuUpper = v.sku.toUpperCase();
          if (seenSkus.has(skuUpper)) {
            throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Duplicate SKU "${v.sku}" found in your variants. Each variant must have a unique SKU.`);
          }
          seenSkus.add(skuUpper);

          const existingWithSku = await Product.findOne({
            'variants.sku': v.sku
          }).select('name');

          if (existingWithSku) {
            throw new ApiError(
              HTTP_STATUS.CONFLICT,
              `SKU "${v.sku}" is already in use by product "${existingWithSku.name}". Please enter a unique SKU (e.g. ${v.sku}-2).`
            );
          }
        }
      }

      const variantStockSum = data.variants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0);
      data.inventory = data.inventory || {};

      // STRICT CHECK: If totalStock is specified, it MUST match the sum of variant stock!
      if (data.inventory.totalStock !== undefined && data.inventory.totalStock !== null && data.inventory.totalStock !== '') {
        const declaredTotal = Number(data.inventory.totalStock);
        if (declaredTotal !== variantStockSum) {
          throw new ApiError(
            HTTP_STATUS.BAD_REQUEST,
            `Total stock (${declaredTotal}) does not match the sum of variant stock (${variantStockSum}). They must be exactly equal.`
          );
        }
      } else {
        data.inventory.totalStock = variantStockSum;
      }

      if ((!data.pricing?.basePrice || data.pricing.basePrice === 0) && data.variants[0]?.price) {
        data.pricing = data.pricing || {};
        data.pricing.basePrice = Number(data.variants[0].price);
      }
    }


    // Process images and ensure each has a publicId
    if (data.images && Array.isArray(data.images) && data.images.length > 0) {
      data.images = data.images.map((img, idx) => {
        if (typeof img === 'string') {
          return {
            url: img,
            publicId: `img_${Date.now()}_${idx}`,
            isPrimary: idx === 0,
            displayOrder: idx
          };
        }
        return {
          ...img,
          publicId: img.publicId || `img_${Date.now()}_${idx}`,
          isPrimary: img.isPrimary !== undefined ? img.isPrimary : idx === 0,
          displayOrder: img.displayOrder !== undefined ? img.displayOrder : idx
        };
      });

      if (!data.thumbnail && data.images[0]) {
        data.thumbnail = data.images[0];
      }
    }

    if (data.status === PRODUCT_STATUS.PUBLISHED) {
      data.isPublished = true;
    }

    data.createdBy = userId;
    return await ProductRepository.create(data);
  }

  async updateProduct(id, data, userId) {
    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
    }

    if (data.slug) {
      let candidateSlug = data.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      if (await ProductRepository.slugExists(candidateSlug, id)) {
        candidateSlug = `${candidateSlug}-${Date.now().toString(36).slice(-3)}`;
      }
      data.slug = candidateSlug;
    }

    if (data.subCategory) {
      const sub = await CategoryRepository.findById(data.subCategory);
      if (!sub) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Subcategory not found');
      }
      const actualCategory = data.category || (product.category ? product.category._id || product.category : null);
      const parentId = sub.parentCategory?._id ? sub.parentCategory._id.toString() : sub.parentCategory?.toString();
      if (parentId && actualCategory && parentId !== actualCategory.toString()) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Subcategory does not belong to the selected Category');
      }
    }

    if (data.variants && data.variants.length > 0) {
      data.variants = data.variants.map((v) => {
        const cleaned = { ...v };
        if (!cleaned.sku || !cleaned.sku.toString().trim()) {
          delete cleaned.sku;
        } else {
          cleaned.sku = cleaned.sku.toString().trim();
        }
        cleaned.price = Number(cleaned.price) || 0;
        cleaned.stock = Number(cleaned.stock) || 0;
        return cleaned;
      });

      // Check for duplicate SKUs in the request and database
      const seenSkus = new Set();
      for (const v of data.variants) {
        if (v.sku) {
          const skuUpper = v.sku.toUpperCase();
          if (seenSkus.has(skuUpper)) {
            throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Duplicate SKU "${v.sku}" found in your variants. Each variant must have a unique SKU.`);
          }
          seenSkus.add(skuUpper);

          const existingWithSku = await Product.findOne({
            'variants.sku': v.sku,
            _id: { $ne: id }
          }).select('name');

          if (existingWithSku) {
            throw new ApiError(
              HTTP_STATUS.CONFLICT,
              `SKU "${v.sku}" is already in use by product "${existingWithSku.name}". Please enter a unique SKU.`
            );
          }
        }
      }

      const variantStockSum = data.variants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0);
      data.inventory = data.inventory || {};

      // STRICT CHECK: If totalStock is specified, it MUST match the sum of variant stock!
      if (data.inventory.totalStock !== undefined && data.inventory.totalStock !== null && data.inventory.totalStock !== '') {
        const declaredTotal = Number(data.inventory.totalStock);
        if (declaredTotal !== variantStockSum) {
          throw new ApiError(
            HTTP_STATUS.BAD_REQUEST,
            `Total stock (${declaredTotal}) does not match the sum of variant stock (${variantStockSum}). They must be exactly equal.`
          );
        }
      } else {
        data.inventory.totalStock = variantStockSum;
      }
    } else if (data.inventory?.totalStock !== undefined && product.variants?.length === 1) {
      data.variants = product.variants.map((v, i) => i === 0 ? { ...v.toObject(), stock: Number(data.inventory.totalStock) } : v);
    }

    data.updatedBy = userId;

    return await ProductRepository.updateById(id, data);
  }

  async getProductById(id) {
    const product = await ProductRepository.findById(id);
    if (!product || product.status === PRODUCT_STATUS.DELETED) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
    }
    return product;
  }

  async getProductBySlug(slug) {
    const product = await ProductRepository.findBySlug(slug);
    if (!product) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
    }
    return product;
  }

  async softDeleteProduct(id) {
    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
    }
    return await ProductRepository.softDelete(id);
  }

  async restoreProduct(id) {
    return await ProductRepository.restore(id);
  }

  async updateStatus(id, status) {
    if (!Object.values(PRODUCT_STATUS).includes(status)) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid status');
    }
    return await ProductRepository.updateById(id, { status });
  }

  async duplicateProduct(id, userId) {
    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
    }

    const productData = product.toObject();
    delete productData._id;
    delete productData.createdAt;
    delete productData.updatedAt;
    
    productData.name = `${productData.name} (Copy)`;
    productData.slug = `${productData.slug}-copy-${Date.now()}`;
    productData.status = PRODUCT_STATUS.DRAFT;
    productData.createdBy = userId;
    productData.updatedBy = userId;

    return await ProductRepository.create(productData);
  }

  async getAllProducts(filters, options) {
    const query = { status: { $ne: PRODUCT_STATUS.DELETED } };

    // Resolve category filter: can be an ObjectId, a slug, or a name
    if (filters.category) {
      const mongoose = (await import('mongoose')).default;
      const Category = (await import('../models/Category.model.js')).default;
      let categoryIds = [];

      if (mongoose.Types.ObjectId.isValid(filters.category)) {
        categoryIds.push(new mongoose.Types.ObjectId(filters.category));
        const subs = await Category.find({ parentCategory: filters.category }).select('_id');
        subs.forEach(s => categoryIds.push(s._id));
      } else {
        const safeCategoryRegex = createSafeRegex(filters.category, { exact: true, maxLength: 64 });
        const categoryConditions = [{ slug: filters.category.toLowerCase() }];
        if (safeCategoryRegex) {
          categoryConditions.push({ name: { $regex: safeCategoryRegex } });
        }
        const matchedCats = await Category.find({
          $or: categoryConditions
        }).select('_id');

        for (const cat of matchedCats) {
          categoryIds.push(cat._id);
          const subs = await Category.find({ parentCategory: cat._id }).select('_id');
          subs.forEach(s => categoryIds.push(s._id));
        }
      }

      if (categoryIds.length > 0) {
        query.category = { $in: categoryIds };
      } else {
        query.category = null;
      }
    }

    if (filters.brand) query.brand = filters.brand;
    if (filters.status) query.status = filters.status;
    if (filters.isFeatured) query.isFeatured = filters.isFeatured === 'true';
    if (filters.isTrending) query.isTrending = filters.isTrending === 'true';
    if (filters.isNewArrival) query.isNewArrival = filters.isNewArrival === 'true';
    
    if (filters.search) {
      query.$text = { $search: filters.search };
    }

    if (filters.minPrice || filters.maxPrice) {
      query['pricing.basePrice'] = {};
      if (filters.minPrice) query['pricing.basePrice'].$gte = Number(filters.minPrice);
      if (filters.maxPrice) query['pricing.basePrice'].$lte = Number(filters.maxPrice);
    }

    // Only return PUBLISHED for non-admins
    if (options.role !== 'admin' && options.role !== 'superadmin') {
      query.status = PRODUCT_STATUS.PUBLISHED;
    }

    return await ProductRepository.findAll(query, options);
  }
}

export default new ProductService();
