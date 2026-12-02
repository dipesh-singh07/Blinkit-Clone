const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");
const { pick } = require("../utils/cartHelper");

const PRODUCT_FIELDS = ["name", "description", "price", "image", "category", "quantity", "unit", "brand", "isAvailable"];

const SORT_MAP = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 }
};

const productController = {
    getHomePage: async (req, res, next) => {
        try {
            const [categories, products] = await Promise.all([
                Category.find().sort({ createdAt: 1 }),
                Product.find({ isAvailable: true }).populate("category").limit(16)
            ]);
            res.render("home", {
                user: req.user,
                categories,
                products,
                cartCount: 0,
                title: "Blinkit - Groceries in 10 Minutes"
            });
        } catch (error) {
            next(error);
        }
    },

    getAllProducts: async (req, res, next) => {
        try {
            const { search, category, sort } = req.query;
            const query = { isAvailable: true };

            if (search && search.trim()) query.name = { $regex: search.trim(), $options: "i" };
            if (category && mongoose.Types.ObjectId.isValid(category)) query.category = category;

            const sortOption = SORT_MAP[sort] || { createdAt: -1 };
            const [products, categories] = await Promise.all([
                Product.find(query).populate("category").sort(sortOption),
                Category.find().sort({ name: 1 })
            ]);

            res.render("products", {
                user: req.user,
                products,
                categories,
                selectedCategory: category || "",
                searchQuery: search || "",
                selectedSort: sort || "newest",
                cartCount: 0,
                title: "All Products - Blinkit"
            });
        } catch (error) {
            next(error);
        }
    },

    searchProductsApi: async (req, res, next) => {
        try {
            const term = (req.query.name || req.query.q || "").trim();
            if (!term) return res.status(400).json({ success: false, message: "Search term is required." });

            const products = await Product.find({ name: { $regex: term, $options: "i" }, isAvailable: true }).populate("category");
            return res.status(200).json({ success: true, count: products.length, data: products });
        } catch (error) {
            next(error);
        }
    },

    getProductsByCategory: async (req, res, next) => {
        try {
            const { categoryId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(categoryId)) return res.redirect("/products");

            const [products, category, categories] = await Promise.all([
                Product.find({ category: categoryId, isAvailable: true }).populate("category"),
                Category.findById(categoryId),
                Category.find().sort({ name: 1 })
            ]);

            res.render("products", {
                user: req.user,
                products,
                categories,
                selectedCategory: categoryId,
                searchQuery: "",
                selectedSort: "newest",
                cartCount: 0,
                title: `${category ? category.name : "Category"} - Blinkit`
            });
        } catch (error) {
            next(error);
        }
    },

    getProductById: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.redirect("/products");

            const product = await Product.findById(req.params.id).populate("category");
            if (!product) {
                return res.status(404).render("404", { user: req.user, cartCount: 0, title: "Product Not Found - Blinkit" });
            }

            const relatedProducts = product.category
                ? await Product.find({ category: product.category._id, _id: { $ne: product._id }, isAvailable: true }).limit(4)
                : [];

            res.render("product-details", {
                user: req.user,
                product,
                relatedProducts,
                cartCount: 0,
                title: `${product.name} - Blinkit`
            });
        } catch (error) {
            next(error);
        }
    },

    createProduct: async (req, res, next) => {
        try {
            const { name, price, category, quantity } = req.body;
            if (!name || price === undefined || !category) {
                return res.status(400).json({ success: false, message: "Name, price, and category are required." });
            }
            if (!mongoose.Types.ObjectId.isValid(category) || !(await Category.findById(category))) {
                return res.status(400).json({ success: false, message: "Please select a valid category." });
            }

            const data = pick(req.body, PRODUCT_FIELDS);
            data.name = name.trim();
            data.price = Number(price);
            data.quantity = quantity !== undefined && quantity !== "" ? Number(quantity) : 100;
            if (!data.image) delete data.image;

            const newProduct = await Product.create(data);
            return res.status(201).json({ success: true, message: "Product created successfully.", data: newProduct });
        } catch (error) {
            next(error);
        }
    },

    updateProduct: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid product ID." });
            }

            const updates = pick(req.body, PRODUCT_FIELDS);
            if (updates.price !== undefined) updates.price = Number(updates.price);
            if (updates.quantity !== undefined) updates.quantity = Number(updates.quantity);

            const updated = await Product.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
            if (!updated) return res.status(404).json({ success: false, message: "Product not found." });

            return res.status(200).json({ success: true, message: "Product updated successfully.", data: updated });
        } catch (error) {
            next(error);
        }
    },

    deleteProduct: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid product ID." });
            }
            const deleted = await Product.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ success: false, message: "Product not found." });

            return res.status(200).json({ success: true, message: "Product deleted successfully." });
        } catch (error) {
            next(error);
        }
    },

    getCategories: async (req, res, next) => {
        try {
            const categories = await Category.find().sort({ name: 1 });
            return res.status(200).json({ success: true, data: categories });
        } catch (error) {
            next(error);
        }
    },

    createCategory: async (req, res, next) => {
        try {
            const { name, description, image } = req.body;
            if (!name || !name.trim()) return res.status(400).json({ success: false, message: "Category name is required." });

            const newCategory = await Category.create({ name: name.trim(), description: description || "", image: image || "" });
            return res.status(201).json({ success: true, message: "Category created successfully.", data: newCategory });
        } catch (error) {
            next(error);
        }
    },

    updateCategory: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid category ID." });
            }
            const updates = pick(req.body, ["name", "description", "image"]);
            const updated = await Category.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
            if (!updated) return res.status(404).json({ success: false, message: "Category not found." });

            return res.status(200).json({ success: true, message: "Category updated successfully.", data: updated });
        } catch (error) {
            next(error);
        }
    },

    deleteCategory: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid category ID." });
            }
            const linkedProducts = await Product.countDocuments({ category: req.params.id });
            if (linkedProducts > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot delete category with ${linkedProducts} product(s). Delete or reassign products first.`
                });
            }
            const deleted = await Category.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ success: false, message: "Category not found." });

            return res.status(200).json({ success: true, message: "Category deleted successfully." });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = productController;
