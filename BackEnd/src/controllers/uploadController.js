const httpStatus = require("http-status").status;
const cloudinary = require("cloudinary").v2;

const uploadImage = (req, res) => {
  if (!req.file) {
    return res.status(httpStatus.BAD_REQUEST).json({
      message: "Không có tệp nào được tải lên!",
    });
  }

  return res.status(httpStatus.OK).json({
    message: "Tải ảnh lên thành công!",
    url: req.file.path, // Link ảnh từ Cloudinary
  });
};

const uploadDocument = (req, res) => {
  if (!req.file) {
    return res.status(httpStatus.BAD_REQUEST).json({
      message: "Không có tệp nào được tải lên!",
    });
  }

  // Use the second Cloudinary account
  const cloud_name = process.env.CLOUDINARY_DOC_NAME;
  const api_key = process.env.CLOUDINARY_DOC_KEY;
  const api_secret = process.env.CLOUDINARY_DOC_SECRET;

  const removeAccents = (str) => {
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
  };

  // Sửa lỗi multer mã hóa sai UTF-8 thành latin1
  let originalName = req.file.originalname;
  try {
    originalName = Buffer.from(originalName, 'latin1').toString('utf8');
  } catch(e) {}

  // Lấy đuôi file và tên gốc
  const ext = originalName.split('.').pop();
  let baseName = originalName.replace(`.${ext}`, '');
  
  // Xóa dấu tiếng Việt và thay thế khoảng trắng/ký tự đặc biệt bằng dấu gạch dưới
  baseName = removeAccents(baseName).replace(/[^a-zA-Z0-9]/g, '_');
  
  let uniqueFilename = `${baseName}_${Date.now()}`;
  if (ext.toLowerCase() !== 'pdf') {
    uniqueFilename += `.${ext}`;
  }

  const uploadStream = cloudinary.uploader.upload_stream(
    {
      cloud_name,
      api_key,
      api_secret,
      resource_type: "auto",
      folder: "flashcard_docs",
      public_id: uniqueFilename
    },
    (error, result) => {
      if (error) {
        console.error("Cloudinary Upload Error:", error);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
          message: "Lỗi khi tải tài liệu lên Cloudinary",
          error
        });
      }
      return res.status(httpStatus.OK).json({
        message: "Tải tài liệu lên thành công!",
        url: result.secure_url,
      });
    }
  );

  uploadStream.end(req.file.buffer);
};

module.exports = {
  uploadImage,
  uploadDocument
};
