import AppError from '../utils/AppError.js';
import { protectedMediaPath } from '../utils/media.js';

export async function uploadImage(req, res) {
  if (!req.file) throw new AppError('Choose an image file to upload.', 422, 'FILE_REQUIRED');

  const relativeFile = req.uploadFolder ? `${req.uploadFolder}/${req.file.filename}` : req.file.filename;
  const url = protectedMediaPath(`/uploads/${relativeFile}`);

  res.status(201).json({
    success: true,
    data: {
      url,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size
    }
  });
}
