import dns from "dns";
import mongoose from "mongoose";

// Fix Windows/c-ares SRV lookup failures (querySrv ECONNREFUSED) for mongodb+srv://
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async()=>{
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGO_URI)
        console.log("MongoDB connected successfully");
        
    } catch (error) {
        console.log("error occured", error);
        
    }
}

export default connectDB;
