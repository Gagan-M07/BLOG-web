const { uploadImage } = require('../services/uploadService');
const { asyncHandler } = require('../utils/http');

exports.uploadPostImage = asyncHandler(async (req, res) => {
  const purpose = req.body.purpose || 'inline';
  const result = await uploadImage(req.body.image, { folder: `wander-world/posts/${purpose}` });
  if (!result.success) {
    return res.status(result.status || 400).json({ success: false, message: result.message });
  }
  return res.status(201).json({ success: true, url: result.url, width: result.width, height: result.height });
});
