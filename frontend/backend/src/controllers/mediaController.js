import path from 'node:path';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';

export function serveProtectedMedia(req, res, next) {
  const folder = String(req.params.folder || '').replace(/\\/g, '/');
  const filename = path.basename(String(req.params.filename || ''));
  if (!filename || filename !== req.params.filename || filename.includes('..') || (folder && !['purchase_order', 'user', 'qa', 'rework'].includes(folder))) {
    return next(new AppError('Media file not found.', 404, 'MEDIA_NOT_FOUND'));
  }

  const root = path.resolve(process.cwd(), env.uploads.directory);

  const target = folder ? path.join(root, folder) : root;
  return res.sendFile(filename, {
    root: target,
    dotfiles: 'deny',
    headers: {
      'Cache-Control': 'private, max-age=300, must-revalidate',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Content-Disposition': 'inline'
    }
  }, (error) => {
    if (error) {
      if (!res.headersSent && error.statusCode === 404) {
        return next(new AppError('Media file not found.', 404, 'MEDIA_NOT_FOUND'));
      }
      return next(error);
    }
  });
}
