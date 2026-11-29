import mongoose from "mongoose";

let connectionPromise;

const connectToDb = async () => {
  if (mongoose.connection.readyState === 1) return;

  connectionPromise ??= mongoose
    .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/gymshark")
    .then(() => {
      console.log("Connected to MongoDB successfully: gymshark");
    })
    .catch((error) => {
      console.warn("MongoDB connection warning:", error.message);
      console.warn("Hankook account and order routes require MongoDB and will return 503 until it is available.");
    })
    .finally(() => {
      connectionPromise = undefined;
    });

  await connectionPromise;
};

export default connectToDb;
