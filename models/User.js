const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 60 },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"]
        },
        password: { type: String, required: [true, "Password is required"], minlength: 6 },
        role: { type: String, enum: ["customer", "admin", "delivery"], default: "customer" },
        address: { type: String, trim: true, default: "Flat 101, Sunshine Heights, Mumbai, India" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
