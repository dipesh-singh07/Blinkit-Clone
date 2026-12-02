const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: "" },
    unit: { type: String, default: "1 unit" }
});

const orderSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        items: [orderItemSchema],
        totalAmount: { type: Number, required: true, min: 0 },
        address: { type: String, required: [true, "Delivery address is required"], trim: true },
        status: {
            type: String,
            enum: ["placed", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"],
            default: "placed",
            index: true
        },
        paymentStatus: { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
        deliveryUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
