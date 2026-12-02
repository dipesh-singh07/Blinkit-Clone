const { isApiRequest } = require("../utils/cartHelper");

const errorHandler = (err, req, res, next) => {
    console.error("Unhandled Error:", err.message);

    let statusCode = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);
    let message = err.message || "Internal Server Error";

    if (err.name === "CastError") {
        statusCode = 404;
        message = "Resource not found.";
    } else if (err.code === 11000) {
        statusCode = 400;
        const field = Object.keys(err.keyValue || {})[0] || "field";
        message = `Duplicate value for '${field}'.`;
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors).map((e) => e.message).join(", ");
    }

    if (!isApiRequest(req)) {
        return res.status(statusCode).render("error", {
            user: req.user || null,
            cartCount: 0,
            title: `Error ${statusCode} - Blinkit`,
            statusCode,
            message: process.env.NODE_ENV === "production" && statusCode === 500
                ? "Something went wrong. Please try again."
                : message
        });
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorHandler;
