const express = require('express');
const router = express.Router();
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { verifyToken } = require('../middleware/auth');

// ── Configuration ──────────────────────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'images');
const THUMB_DIR = path.join(__dirname, '..', 'uploads', 'thumbnails');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
const THUMB_WIDTH = 200;
const THUMB_HEIGHT = 200;

// Ensure directories exist
[UPLOAD_DIR, THUMB_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Multer Configuration ───────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// ── Routes ─────────────────────────────────────────────────────────────────────

/**
 * POST /api/uploads/image
 * Upload a single image with automatic thumbnail generation
 */
router.post('/image', verifyToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const file = req.file;
    const filename = file.filename;
    const thumbFilename = `thumb_${filename.replace(path.extname(filename), '.webp')}`;

    // Generate thumbnail (skip for SVGs)
    if (file.mimetype !== 'image/svg+xml') {
      await sharp(file.path)
        .resize(THUMB_WIDTH, THUMB_HEIGHT, { fit: 'cover' })
        .webp({ quality: 80 })
        .toFile(path.join(THUMB_DIR, thumbFilename));
    }

    // Optimize original if JPEG/PNG (convert to WebP, keep original too)
    let optimizedFilename = filename;
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) {
      optimizedFilename = filename.replace(path.extname(filename), '.webp');
      await sharp(file.path)
        .webp({ quality: 85 })
        .toFile(path.join(UPLOAD_DIR, optimizedFilename));
    }

    res.json({
      ok: true,
      image: {
        original: `/uploads/images/${filename}`,
        optimized: `/uploads/images/${optimizedFilename}`,
        thumbnail: file.mimetype !== 'image/svg+xml' ? `/uploads/thumbnails/${thumbFilename}` : `/uploads/images/${filename}`,
        filename,
        mimetype: file.mimetype,
        size: file.size,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to process image' });
  }
});

/**
 * POST /api/uploads/images
 * Upload multiple images (max 10)
 */
router.post('/images', verifyToken, upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No image files provided' });
    }

    const results = [];

    for (const file of req.files) {
      const filename = file.filename;
      const thumbFilename = `thumb_${filename.replace(path.extname(filename), '.webp')}`;

      if (file.mimetype !== 'image/svg+xml') {
        await sharp(file.path)
          .resize(THUMB_WIDTH, THUMB_HEIGHT, { fit: 'cover' })
          .webp({ quality: 80 })
          .toFile(path.join(THUMB_DIR, thumbFilename));
      }

      results.push({
        original: `/uploads/images/${filename}`,
        thumbnail: file.mimetype !== 'image/svg+xml' ? `/uploads/thumbnails/${thumbFilename}` : `/uploads/images/${filename}`,
        filename,
        size: file.size,
      });
    }

    res.json({ ok: true, images: results });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to process images' });
  }
});

/**
 * GET /api/uploads/list
 * List all uploaded images
 */
router.get('/list', verifyToken, (req, res) => {
  try {
    const files = fs.readdirSync(UPLOAD_DIR)
      .filter(f => !f.startsWith('.'))
      .map(filename => {
        const stats = fs.statSync(path.join(UPLOAD_DIR, filename));
        return {
          filename,
          url: `/uploads/images/${filename}`,
          thumbnail: `/uploads/thumbnails/thumb_${filename.replace(path.extname(filename), '.webp')}`,
          size: stats.size,
          uploadedAt: stats.mtime,
        };
      })
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    res.json(files);
  } catch (error) {
    console.error('List error:', error);
    res.status(500).json({ error: 'Failed to list images' });
  }
});

/**
 * DELETE /api/uploads/:filename
 * Delete an uploaded image and its thumbnail
 */
router.delete('/:filename', verifyToken, (req, res) => {
  try {
    const { filename } = req.params;
    const imagePath = path.join(UPLOAD_DIR, filename);
    const thumbPath = path.join(THUMB_DIR, `thumb_${filename.replace(path.extname(filename), '.webp')}`);

    if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
    if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);

    // Also delete optimized webp version if exists
    const webpPath = path.join(UPLOAD_DIR, filename.replace(path.extname(filename), '.webp'));
    if (webpPath !== imagePath && fs.existsSync(webpPath)) fs.unlinkSync(webpPath);

    res.json({ ok: true, message: 'Image deleted' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete image' });
  }
});

// Error handler for multer
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 5MB.' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

module.exports = router;
