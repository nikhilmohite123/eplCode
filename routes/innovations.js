// routes/innovations.js
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const ctrl    = require('../controllers/innovationController');

// ── Multer storage ──
const uploadDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'img-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
  }
});
const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  allowed.test(path.extname(file.originalname).toLowerCase())
    ? cb(null, true)
    : cb(new Error('Only image files are allowed (jpg, png, gif, webp)'), false);
};
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 }, fileFilter });

// ── Routes ──
router.get(   '/userdetail',                      ctrl.userDetail);  // before /:id
router.post(  '/',    upload.array('images', 10), ctrl.create);
router.get(   '/',                                ctrl.list);
router.get(   '/:id',                             ctrl.getById);
router.put(   '/:id', upload.array('images', 10), ctrl.update);
router.delete('/:id',                             ctrl.remove);

// ── Multer / general error handler ──
router.use((err, req, res, next) => {
  if (err) return res.status(400).json({ success: false, message: err.message });
  next();
});

module.exports = router;