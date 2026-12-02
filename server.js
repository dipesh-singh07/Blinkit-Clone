const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");

dotenv.config();

const connectDB = require("./config/db");
const { optionalAuth } = require("./middleware/auth");
const { isApiRequest } = require("./utils/cartHelper");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routers/authRoutes");
const productRoutes = require("./routers/productRoutes");
const cartRoutes = require("./routers/cartRoutes");
const orderRoutes = require("./routers/orderRoutes");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));
app.use(optionalAuth);

app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, message: "Blinkit API is healthy" });
});

app.use("/", authRoutes);
app.use("/", productRoutes);
app.use("/", cartRoutes);
app.use("/", orderRoutes);

app.use((req, res) => {
    if (isApiRequest(req)) {
        return res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
    }
    res.status(404).render("404", { user: req.user || null, cartCount: 0, title: "404 Not Found - Blinkit" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`Blinkit server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
}

startServer();

module.exports = app;
