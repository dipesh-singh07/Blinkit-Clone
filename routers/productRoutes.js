const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { auth, authorizeRoles } = require("../middleware/auth");

router.get("/", productController.getHomePage);

router.get("/categories", productController.getCategories);
router.post("/categories", auth, authorizeRoles("admin"), productController.createCategory);
router.put("/categories/:id", auth, authorizeRoles("admin"), productController.updateCategory);
router.delete("/categories/:id", auth, authorizeRoles("admin"), productController.deleteCategory);

router.get("/products", productController.getAllProducts);
router.get("/api/products/search", productController.searchProductsApi);
router.get("/products/category/:categoryId", productController.getProductsByCategory);
router.get("/products/:id", productController.getProductById);

router.post("/products", auth, authorizeRoles("admin"), productController.createProduct);
router.put("/products/:id", auth, authorizeRoles("admin"), productController.updateProduct);
router.delete("/products/:id", auth, authorizeRoles("admin"), productController.deleteProduct);

module.exports = router;
