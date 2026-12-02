const express = require("express");
const router = express.Router();
const cartController = require("../controllers/cartController");
const { auth, optionalAuth } = require("../middleware/auth");

router.get("/cart", optionalAuth, cartController.getCartPage);
router.get("/api/cart", optionalAuth, cartController.getCartApi);

router.post("/cart/add", auth, cartController.addToCart);
router.put("/cart/update/:productId", auth, cartController.updateCartItem);
router.delete("/cart/remove/:productId", auth, cartController.removeFromCart);
router.delete("/cart/clear", auth, cartController.clearCart);

module.exports = router;
