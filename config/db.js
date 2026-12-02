const mongoose = require("mongoose");

async function connectDB() {
    const primaryUri = process.env.MONGO_URI;
    const fallbackUri = process.env.MONGO_FALLBACK_URI;

    if (!primaryUri && !fallbackUri) {
        throw new Error("MONGO_URI is not defined in .env");
    }

    try {
        const conn = await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 5000 });
        console.log(`Connected to MongoDB: ${conn.connection.host}`);
    } catch (error) {
        if (fallbackUri && process.env.NODE_ENV !== "production") {
            console.warn(`Primary MongoDB unavailable (${error.message}). Using local fallback...`);
            const conn = await mongoose.connect(fallbackUri, { serverSelectionTimeoutMS: 5000 });
            console.log(`Connected to Local MongoDB: ${conn.connection.host}`);
            return;
        }
        throw error;
    }
}

module.exports = connectDB;
