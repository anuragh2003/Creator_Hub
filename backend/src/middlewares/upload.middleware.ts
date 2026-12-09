import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/aac",
  "audio/flac",
  "audio/webm",
];
const WRITING_DOCUMENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

function createUploader(allowedTypes: string[]) {
  return multer({
    storage,
    fileFilter: (_req, file, cb) => {
      const extension = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
      const octetStreamDocument =
        file.mimetype === "application/octet-stream" &&
        [".pdf", ".doc", ".docx"].includes(extension);
      if (allowedTypes.includes(file.mimetype) || octetStreamDocument) {
        cb(null, true);
      } else {
        cb(new ApiError(400, `Unsupported file type: ${file.mimetype}`));
      }
    },
    limits: { fileSize: MAX_FILE_SIZE },
  });
}

export const upload = createUploader(ALLOWED_TYPES);
export const uploadPost = createUploader([...ALLOWED_TYPES, ...WRITING_DOCUMENT_TYPES]);

export const uploadImage = upload.single("image");
export const uploadImages = upload.array("images", 10);
