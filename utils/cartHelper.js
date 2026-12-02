const Cart = require("../models/Cart");

function pick(source, keys) {
    const result = {};
    for (const key of keys) {
        if (source[key] !== undefined) result[key] = source[key];
    }
    return result;
}

async function getCartCount(userId) {
    if (!userId) return 0;
    const cart = await Cart.findOne({ user: userId }).select("items.quantity");
    if (!cart || !cart.items) return 0;
    return cart.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function isApiRequest(req) {
    const accept = req.headers.accept || "";
    return (
        req.originalUrl.startsWith("/api/") ||
        Boolean(req.is("application/json")) ||
        (accept.includes("application/json") && !accept.includes("text/html")) ||
        (req.method !== "GET" && !accept.includes("text/html")) ||
        !accept.includes("text/html")
    );
}

module.exports = { pick, getCartCount, isApiRequest };
