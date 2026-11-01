import express from "express";
import { singleUpload } from "../middleware/multer.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import getDataUri from "../utils/dataUri.js";
import cloudinary from "../utils/cloudinary.js";

const router = express.Router();

router.route("/upload-video").post(requireAuth, requireRole("instructor"), singleUpload, async(req, res)=> {
    try {
        const file = req.file;
        const fileUri = getDataUri(file)

        const result = await cloudinary.uploader.upload(fileUri, {
            resource_type:"auto"
        })
        res.status(200).json({
            success:true, 
            message:"File uploaded successfully",
            data:result
        })
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message:"Error uploading file"
        })
    }
})

export default router;
