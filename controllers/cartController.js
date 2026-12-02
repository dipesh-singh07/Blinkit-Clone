const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

function calculateCartCount(cart) {
    if (!cart || !cart.items) return 0;
    return cart.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

const cartController = {
    getCartPage: async (req, res, next) => {
        try {
            res.render("cart", {
                user: req.user || null,
                cart: { items: [], totalPrice: 0 },
                cartCount: 0,
                title: "Shopping Cart - Blinkit"
            });
        } catch (error) {
            next(error);
        }
    },

    getCartApi: async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(200).json({ success: true, data: { items: [], totalPrice: 0, cartCount: 0 } });
            }
            const cart = (await Cart.findOne({ user: req.user.userId }).populate("items.product")) || { items: [], totalPrice: 0 };
            return res.status(200).json({
                success: true,
                data: { ...(cart.toObject ? cart.toObject() : cart), cartCount: calculateCartCount(cart) }
            });
        } catch (error) {
            next(error);
        }
    },

    addToCart: async (req, res, next) => {
        try {
            const { productId, quantity } = req.body;
            const addQty = Math.max(1, Number(quantity) || 1);
            if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
                return res.status(400).json({ success: false, message: "Invalid product ID." });
            }

            const product = await Product.findById(productId);
            if (!product) return res.status(404).json({ success: false, message: "Product not found." });
            if (!product.isAvailable || product.quantity <= 0) {
                return res.status(400).json({ success: false, message: "Product is currently out of stock." });
            }

            let cart = await Cart.findOne({ user: req.user.userId });
            if (!cart) cart = new Cart({ user: req.user.userId, items: [], totalPrice: 0 });

            const existing = cart.items.find((item) => item.product.toString() === productId);
            const targetQty = (existing ? existing.quantity : 0) + addQty;
            if (targetQty > product.quantity) {
                return res.status(400).json({ success: false, message: `Only ${product.quantity} units available in stock.` });
            }

            if (existing) {
                existing.quantity = targetQty;
                existing.price = product.price;
            } else {
                cart.items.push({ product: product._id, quantity: targetQty, price: product.price });
            }

            cart.calculateTotal();
            await cart.save();
            await cart.populate("items.product");

            return res.status(200).json({
                success: true,
                message: `${product.name} added to cart!`,
                data: { cart, cartCount: calculateCartCount(cart) }
            });
        } catch (error) {
            next(error);
        }
    },

    updateCartItem: async (req, res, next) => {
        try {
            const { productId } = req.params;
            const targetQty = Number(req.body.quantity);
            if (!mongoose.Types.ObjectId.isValid(productId) || isNaN(targetQty)) {
                return res.status(400).json({ success: false, message: "Valid product ID and quantity are required." });
            }

            const cart = await Cart.findOne({ user: req.user.userId });
            if (!cart) return res.status(404).json({ success: false, message: "Cart not found." });

            const itemIndex = cart.items.findIndex((item) => item.product.toString() === productId);
            if (targetQty <= 0) {
                if (itemIndex > -1) cart.items.splice(itemIndex, 1);
            } else {
                const product = await Product.findById(productId);
                if (!product || !product.isAvailable) return res.status(404).json({ success: false, message: "Product unavailable." });
                if (targetQty > product.quantity) {
                    return res.status(400).json({ success: false, message: `Only ${product.quantity} units available in stock.` });
                }
                if (itemIndex > -1) {
                    cart.items[itemIndex].quantity = targetQty;
                    cart.items[itemIndex].price = product.price;
                } else {
                    cart.items.push({ product: product._id, quantity: targetQty, price: product.price });
                }
            }

            cart.calculateTotal();
            await cart.save();
            await cart.populate("items.product");

            return res.status(200).json({
                success: true,
                message: "Cart updated successfully.",
                data: { cart, cartCount: calculateCartCount(cart) }
            });
        } catch (error) {
            next(error);
        }
    },

    removeFromCart: async (req, res, next) => {
        try {
            const { productId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(productId)) {
                return res.status(400).json({ success: false, message: "Invalid product ID." });
            }

            const cart = await Cart.findOne({ user: req.user.userId });
            if (!cart) return res.status(404).json({ success: false, message: "Cart not found." });

            cart.items = cart.items.filter((item) => item.product.toString() !== productId);
            cart.calculateTotal();
            await cart.save();
            await cart.populate("items.product");

            return res.status(200).json({
                success: true,
                message: "Item removed from cart.",
                data: { cart, cartCount: calculateCartCount(cart) }
            });
        } catch (error) {
            next(error);
        }
    },

    clearCart: async (req, res, next) => {
        try {
            const cart = await Cart.findOne({ user: req.user.userId });
            if (cart) {
                cart.items = [];
                cart.totalPrice = 0;
                await cart.save();
            }
            return res.status(200).json({
                success: true,
                message: "Cart cleared successfully.",
                data: { cart: { items: [], totalPrice: 0 }, cartCount: 0 }
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = cartController;
