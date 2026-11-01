import multer from "multer"

const storage = multer.memoryStorage();
export const singleUpload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max for video
    fileFilter: (req, file, cb) => {
        const allowed = ['video/mp4', 'video/webm', 'video/ogg', 'image/jpeg', 'image/png', 'image/webp'];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('File type not allowed'), false);
        }
    }
}).single("file");
