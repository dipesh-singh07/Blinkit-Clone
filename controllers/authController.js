const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Order = require("../models/Order");
const { isApiRequest } = require("../middleware/auth");

function createTokenCookie(res, user) {
    const payload = { userId: user._id, name: user.name, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
    return token;
}

const authController = {
    getRegisterPage: (req, res) => {
        if (req.user) return res.redirect("/");
        res.render("register", { user: null, title: "Register - Blinkit" });
    },

    getLoginPage: (req, res) => {
        if (req.user) return res.redirect("/");
        res.render("login", { user: null, title: "Login - Blinkit" });
    },

    getDashboardPage: async (req, res, next) => {
        try {
            const user = await User.findById(req.user.userId).select("-password");
            if (!user) return res.redirect("/login");

            const orders = await Order.find({ user: req.user.userId }).sort({ createdAt: -1 }).limit(5);
            res.render("dashboard", { user, orders, cartCount: 0, title: "My Account - Blinkit" });
        } catch (error) {
            next(error);
        }
    },

    register: async (req, res, next) => {
        try {
            const { name, email, password, address } = req.body;
            if (!name || !email || !password || !address || !name.trim() || !email.trim() || !password.trim() || !address.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide Full Name, Email Address, Password, and Delivery Address."
                });
            }

            if (password.length < 6) {
                return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });
            }

            if (await User.findOne({ email: email.toLowerCase().trim() })) {
                return res.status(400).json({ success: false, message: "An account with this email already exists." });
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            const newUser = await User.create({
                name: name.trim(),
                email: email.toLowerCase().trim(),
                password: hashedPassword,
                role: "customer",
                address: address.trim()
            });

            return res.status(201).json({
                success: true,
                message: "User registered successfully! You can now log in.",
                data: { userId: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role }
            });
        } catch (error) {
            next(error);
        }
    },

    login: async (req, res, next) => {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ success: false, message: "Please provide both email and password." });
            }

            const user = await User.findOne({ email: email.toLowerCase().trim() });
            if (!user || !(await bcrypt.compare(password, user.password))) {
                return res.status(401).json({ success: false, message: "Invalid email or password." });
            }

            const token = createTokenCookie(res, user);
            const redirectUrl = user.role === "admin" ? "/admin" : user.role === "delivery" ? "/delivery" : "/";

            return res.status(200).json({
                success: true,
                message: `Welcome back, ${user.name}!`,
                data: { token, role: user.role, redirectUrl }
            });
        } catch (error) {
            next(error);
        }
    },

    updateProfile: async (req, res, next) => {
        try {
            const updates = {};
            if (req.body.name && req.body.name.trim()) updates.name = req.body.name.trim();
            if (req.body.address && req.body.address.trim()) updates.address = req.body.address.trim();

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({ success: false, message: "Please provide name or address to update." });
            }

            const user = await User.findByIdAndUpdate(
                req.user.userId,
                { $set: updates },
                { new: true, runValidators: true }
            ).select("-password");

            if (!user) return res.status(404).json({ success: false, message: "User not found." });

            createTokenCookie(res, user);
            return res.status(200).json({ success: true, message: "Profile updated successfully!", data: user });
        } catch (error) {
            next(error);
        }
    },

    logout: (req, res) => {
        res.clearCookie("token");
        if (!isApiRequest(req)) return res.redirect("/login");
        return res.status(200).json({ success: true, message: "Logged out successfully." });
    }
};

module.exports = authController;
