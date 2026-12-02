const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, "Product name is required"], trim: true },
        description: { type: String, trim: true, default: "" },
        price: { type: Number, required: [true, "Price is required"], min: [0, "Price cannot be negative"] },
        image: {
            type: String,
            trim: true,
            default: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=60"
        },
        category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: [true, "Product category is required"], index: true },
        quantity: { type: Number, default: 100, min: [0, "Quantity cannot be negative"] },
        unit: { type: String, trim: true, default: "1 unit" },
        brand: { type: String, trim: true, default: "Generic" },
        isAvailable: { type: Boolean, default: true, index: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
