const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const User = require("../models/User");
const Product = require("../models/Product");
const Category = require("../models/Category");

const VALID_ORDER_STATUSES = ["placed", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"];
const VALID_PAYMENT_STATUSES = ["pending", "paid", "failed"];

async function restoreOrderStock(items) {
    for (const item of items) {
        await Product.updateOne({ _id: item.product }, { $inc: { quantity: item.quantity } });
    }
}

const orderController = {
    getCheckoutPage: async (req, res, next) => {
        try {
            const user = await User.findById(req.user.userId).select("-password");
            res.render("checkout", { user, cartCount: 0, title: "Checkout - Blinkit" });
        } catch (error) {
            next(error);
        }
    },

    getMyOrdersPage: async (req, res, next) => {
        try {
            const orders = await Order.find({ user: req.user.userId })
                .sort({ createdAt: -1 })
                .populate("deliveryUser", "name");

            res.render("orders", { user: req.user, orders, cartCount: 0, title: "My Orders - Blinkit" });
        } catch (error) {
            next(error);
        }
    },

    createOrder: async (req, res, next) => {
        const reserved = [];
        try {
            const { items, address } = req.body;
            const cart = await Cart.findOne({ user: req.user.userId }).populate("items.product");

            let targetItems = Array.isArray(items) && items.length > 0 ? items : null;
            if (!targetItems && cart && cart.items.length > 0) {
                targetItems = cart.items.map((i) => ({ productId: i.product._id || i.product, quantity: i.quantity }));
            }
            if (!targetItems || targetItems.length === 0) {
                return res.status(400).json({ success: false, message: "Your cart is empty. Add items before placing an order." });
            }

            const user = await User.findById(req.user.userId);
            const deliveryAddress = (address && address.trim()) || (user && user.address);
            if (!deliveryAddress) {
                return res.status(400).json({ success: false, message: "Delivery address is required." });
            }

            const orderItems = [];
            let itemsTotal = 0;

            for (const item of targetItems) {
                const productId = item.productId || item.product;
                if (!productId || !mongoose.Types.ObjectId.isValid(productId)) continue;

                const qty = Math.max(1, Number(item.quantity) || 1);
                const updatedProduct = await Product.findOneAndUpdate(
                    { _id: productId, isAvailable: true, quantity: { $gte: qty } },
                    { $inc: { quantity: -qty } },
                    { new: true }
                );

                if (!updatedProduct) {
                    await restoreOrderStock(reserved);
                    const existing = await Product.findById(productId);
                    const msg = existing
                        ? `Insufficient stock for ${existing.name}. Available: ${existing.quantity}.`
                        : "One or more products in your cart are no longer available.";
                    return res.status(400).json({ success: false, message: msg });
                }

                reserved.push({ product: updatedProduct._id, quantity: qty });
                orderItems.push({
                    product: updatedProduct._id,
                    name: updatedProduct.name,
                    quantity: qty,
                    price: updatedProduct.price,
                    image: updatedProduct.image || "",
                    unit: updatedProduct.unit || "1 unit"
                });
                itemsTotal += updatedProduct.price * qty;
            }

            if (orderItems.length === 0) {
                return res.status(400).json({ success: false, message: "No valid products in cart available for order." });
            }

            const newOrder = await Order.create({
                user: req.user.userId,
                items: orderItems,
                totalAmount: itemsTotal + 2,
                address: deliveryAddress,
                status: "placed",
                paymentStatus: "pending"
            });

            if (cart) {
                cart.items = [];
                cart.totalPrice = 0;
                await cart.save();
            }

            return res.status(201).json({
                success: true,
                message: "Order placed successfully! Delivery partner will be assigned shortly.",
                data: newOrder
            });
        } catch (error) {
            await restoreOrderStock(reserved);
            next(error);
        }
    },

    cancelOrder: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid order ID." });
            }

            const order = await Order.findOne({ _id: req.params.id, user: req.user.userId });
            if (!order) return res.status(404).json({ success: false, message: "Order not found." });

            if (["delivered", "cancelled"].includes(order.status)) {
                return res.status(400).json({ success: false, message: `Order cannot be cancelled as it is already ${order.status}.` });
            }

            order.status = "cancelled";
            await order.save();
            await restoreOrderStock(order.items);

            return res.status(200).json({ success: true, message: "Order cancelled and stock restored.", data: order });
        } catch (error) {
            next(error);
        }
    },

    getAdminDashboard: async (req, res, next) => {
        try {
            const [products, categories, orders, deliveryUsers] = await Promise.all([
                Product.find().populate("category").sort({ createdAt: -1 }),
                Category.find().sort({ name: 1 }),
                Order.find().populate("user", "name email").populate("deliveryUser", "name").sort({ createdAt: -1 }),
                User.find({ role: "delivery" }).select("name email")
            ]);

            const totalRevenue = orders
                .filter((o) => o.status !== "cancelled")
                .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
            const activeOrders = orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length;
            const lowStockCount = products.filter((p) => p.quantity <= 10).length;

            res.render("admin", {
                user: req.user,
                products,
                categories,
                orders,
                deliveryUsers,
                stats: { totalRevenue, activeOrders, lowStockCount },
                cartCount: 0,
                title: "Admin Dashboard - Blinkit"
            });
        } catch (error) {
            next(error);
        }
    },

    adminUpdateOrderStatus: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid order ID." });
            }

            const order = await Order.findById(req.params.id);
            if (!order) return res.status(404).json({ success: false, message: "Order not found." });

            const { status, paymentStatus, deliveryUser } = req.body;
            if (status && !VALID_ORDER_STATUSES.includes(status)) {
                return res.status(400).json({ success: false, message: "Invalid order status." });
            }
            if (paymentStatus && !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
                return res.status(400).json({ success: false, message: "Invalid payment status." });
            }

            const wasCancelled = order.status === "cancelled";
            if (status) order.status = status;
            if (paymentStatus) order.paymentStatus = paymentStatus;

            if (deliveryUser === "") {
                order.deliveryUser = null;
            } else if (deliveryUser && mongoose.Types.ObjectId.isValid(deliveryUser)) {
                const rider = await User.findOne({ _id: deliveryUser, role: { $in: ["delivery", "admin"] } });
                if (!rider) return res.status(400).json({ success: false, message: "Invalid delivery partner." });
                order.deliveryUser = rider._id;
            }

            await order.save();
            if (!wasCancelled && order.status === "cancelled") {
                await restoreOrderStock(order.items);
            }

            return res.status(200).json({ success: true, message: "Order updated successfully.", data: order });
        } catch (error) {
            next(error);
        }
    },

    getDeliveryDashboard: async (req, res, next) => {
        try {
            const filter =
                req.user.role === "admin"
                    ? { status: { $ne: "cancelled" } }
                    : {
                          $or: [
                              { deliveryUser: req.user.userId },
                              { deliveryUser: null, status: { $in: ["confirmed", "preparing", "out_for_delivery"] } }
                          ]
                      };

            const orders = await Order.find(filter).populate("user", "name email address").sort({ createdAt: -1 });
            res.render("delivery", { user: req.user, orders, cartCount: 0, title: "Delivery Partner Dashboard - Blinkit" });
        } catch (error) {
            next(error);
        }
    },

    deliveryUpdateOrderStatus: async (req, res, next) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid order ID." });
            }

            const { status } = req.body;
            if (!["out_for_delivery", "delivered"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Delivery partners can only change status to 'out_for_delivery' or 'delivered'."
                });
            }

            const order = await Order.findById(req.params.id);
            if (!order) return res.status(404).json({ success: false, message: "Order not found." });

            if (["delivered", "cancelled"].includes(order.status)) {
                return res.status(400).json({ success: false, message: `Order is already ${order.status}.` });
            }

            if (order.deliveryUser && String(order.deliveryUser) !== String(req.user.userId) && req.user.role !== "admin") {
                return res.status(403).json({ success: false, message: "This order is assigned to another delivery partner." });
            }

            if (!order.deliveryUser) order.deliveryUser = req.user.userId;
            order.status = status;
            if (status === "delivered") order.paymentStatus = "paid";

            await order.save();
            return res.status(200).json({ success: true, message: `Order marked as ${status}!`, data: order });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = orderController;
