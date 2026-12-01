const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Game = require('../models/Game');
const User = require('../models/User');
const Category = require('../models/Category');
const { protect, requireAdmin, requireSuperAdmin } = require('../middleware/authMiddleware');

// Tất cả route /api/admin đều yêu cầu đăng nhập và có quyền Admin trở lên
router.use(protect, requireAdmin);

const toSlug = (str = '') =>
  str
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const findGameByParam = async (paramId) => {
  const numericId = Number(paramId);
  if (!Number.isNaN(numericId) && String(numericId) === String(paramId)) {
    const byNum = await Game.findOne({ id: numericId });
    if (byNum) return byNum;
  }
  if (mongoose.Types.ObjectId.isValid(paramId)) {
    return Game.findById(paramId);
  }
  return null;
};

const syncCategoriesFromGames = async () => {
  const [distinctCategories, distinctTags] = await Promise.all([
    Game.distinct('categories'),
    Game.distinct('tags'),
  ]);

  const ops = [];
  for (const name of distinctCategories.filter(Boolean)) {
    const clean = name.trim();
    const slug = toSlug(clean);
    if (!slug) continue;
    ops.push({
      updateOne: {
        filter: { slug, type: 'category' },
        update: { $setOnInsert: { name: clean, slug, type: 'category', isActive: true } },
        upsert: true,
      },
    });
  }

  for (const name of distinctTags.filter(Boolean)) {
    const clean = name.trim();
    const slug = toSlug(clean);
    if (!slug) continue;
    ops.push({
      updateOne: {
        filter: { slug, type: 'tag' },
        update: { $setOnInsert: { name: clean, slug, type: 'tag', isActive: true } },
        upsert: true,
      },
    });
  }

  if (ops.length > 0) {
    await Category.bulkWrite(ops, { ordered: false });
  }
  return ops.length;
};

// ============================================================
// 1. DASHBOARD OVERVIEW
// ============================================================
router.get('/dashboard', async (req, res) => {
  try {
    const [
      totalGames,
      freeGames,
      totalUsers,
      adminCount,
      superadminCount,
      lockedUsers,
      recentUsers,
      recentGames,
      topTags,
      topCategories,
      purchaseAgg,
    ] = await Promise.all([
      Game.countDocuments(),
      Game.countDocuments({ $or: [{ is_free: true }, { price_raw: 0 }] }),
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'superadmin' }),
      User.countDocuments({ isActive: false }),
      User.find().select('-password').sort({ createdAt: -1 }).limit(5),
      Game.find().sort({ _id: -1 }).limit(5),
      Game.aggregate([
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Game.aggregate([
        { $unwind: '$categories' },
        { $group: { _id: '$categories', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      User.aggregate([
        { $unwind: '$purchasedGames' },
        {
          $group: {
            _id: '$purchasedGames',
            purchaseCount: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'games',
            localField: '_id',
            foreignField: 'id',
            as: 'gameInfo',
          },
        },
        { $unwind: { path: '$gameInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            gameId: '$_id',
            purchaseCount: 1,
            name: '$gameInfo.name',
            header_img: '$gameInfo.header_img',
            developer: '$gameInfo.developer',
            price: '$gameInfo.price',
            price_raw: { $ifNull: ['$gameInfo.price_raw', 0] },
            revenue: {
              $multiply: ['$purchaseCount', { $ifNull: ['$gameInfo.price_raw', 0] }],
            },
          },
        },
        { $sort: { purchaseCount: -1 } },
      ]),
    ]);

    const totalPurchases = purchaseAgg.reduce((acc, item) => acc + item.purchaseCount, 0);
    const totalRevenue = purchaseAgg.reduce((acc, item) => acc + (item.revenue || 0), 0);
    const regularUsers = Math.max(0, totalUsers - adminCount - superadminCount);

    res.json({
      success: true,
      stats: {
        games: {
          total: totalGames,
          free: freeGames,
          paid: Math.max(0, totalGames - freeGames),
        },
        users: {
          total: totalUsers,
          regular: regularUsers,
          admins: adminCount,
          superadmins: superadminCount,
          locked: lockedUsers,
        },
        orders: {
          totalPurchases,
          totalRevenue,
        },
      },
      topPurchasedGames: purchaseAgg.slice(0, 5),
      topTags: topTags.map((t) => ({ name: t._id, count: t.count })),
      topCategories: topCategories.map((c) => ({ name: c._id, count: c.count })),
      recentUsers,
      recentGames,
    });
  } catch (error) {
    console.error('Lỗi Admin Dashboard:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================================
// 2. QUẢN LÝ GAME (CRUD)
// ============================================================
router.get('/games', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const tag = (req.query.tag || '').trim();
    const priceType = req.query.priceType || 'all';

    const query = {};

    if (search) {
      const orConditions = [
        { name: { $regex: search, $options: 'i' } },
        { developer: { $regex: search, $options: 'i' } },
      ];
      if (/^\d+$/.test(search)) {
        orConditions.push({ id: Number(search) });
      }
      query.$or = orConditions;
    }

    if (category) {
      query.categories = category;
    }

    if (tag) {
      query.tags = tag;
    }

    if (priceType === 'free') {
      query.$and = [...(query.$and || []), { $or: [{ is_free: true }, { price_raw: 0 }] }];
    } else if (priceType === 'paid') {
      query.$and = [...(query.$and || []), { price_raw: { $gt: 0 } }];
    }

    const [games, totalGames] = await Promise.all([
      Game.find(query)
        .sort({ _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Game.countDocuments(query),
    ]);

    res.json({
      success: true,
      currentPage: page,
      totalPages: Math.max(1, Math.ceil(totalGames / limit)),
      totalGames,
      data: games,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/games', async (req, res) => {
  try {
    const {
      id,
      name,
      release_date,
      price,
      price_raw,
      about,
      header_img,
      supported_languages,
      developer,
      publisher,
      categories,
      screenshots,
      user_score,
      tags,
      is_free,
      description,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Tên game không được để trống.' });
    }

    let gameId = id !== undefined && id !== '' ? Number(id) : null;
    if (gameId !== null) {
      if (Number.isNaN(gameId) || gameId <= 0) {
        return res.status(400).json({ success: false, message: 'Game ID phải là số nguyên dương.' });
      }
      const existing = await Game.findOne({ id: gameId });
      if (existing) {
        return res.status(400).json({ success: false, message: `Game ID ${gameId} đã tồn tại.` });
      }
    } else {
      const maxGame = await Game.findOne().sort({ id: -1 }).select('id');
      gameId = (maxGame?.id || 1000000) + 1;
    }

    const numericPrice = Math.max(0, Number(price_raw) || 0);
    const isFreeFlag = Boolean(is_free) || numericPrice === 0;
    const formattedPrice =
      price && price.trim()
        ? price.trim()
        : isFreeFlag
          ? 'Miễn phí'
          : `${numericPrice.toLocaleString('vi-VN')}₫`;

    const cleanArray = (arr) =>
      Array.isArray(arr)
        ? [...new Set(arr.map((item) => String(item).trim()).filter(Boolean))]
        : [];

    const newGame = await Game.create({
      id: gameId,
      name: name.trim(),
      release_date: release_date || new Date().toISOString().slice(0, 10),
      price: formattedPrice,
      price_raw: isFreeFlag ? 0 : numericPrice,
      is_free: isFreeFlag,
      about: about || '',
      description: description || about || '',
      header_img: header_img || 'https://placehold.co/460x215/162232/F0EDE6?text=Game+Cover',
      supported_languages: supported_languages || 'English',
      developer: developer || 'Unknown Studio',
      publisher: publisher || developer || 'Unknown Publisher',
      categories: cleanArray(categories),
      tags: cleanArray(tags),
      screenshots: cleanArray(screenshots),
      user_score: user_score ?? '',
    });

    res.status(201).json({
      success: true,
      message: 'Thêm game mới thành công.',
      data: newGame,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/games/:id', async (req, res) => {
  try {
    const game = await findGameByParam(req.params.id);
    if (!game) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy game.' });
    }

    const {
      name,
      release_date,
      price,
      price_raw,
      about,
      header_img,
      supported_languages,
      developer,
      publisher,
      categories,
      screenshots,
      user_score,
      tags,
      is_free,
      description,
    } = req.body;

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ success: false, message: 'Tên game không được để trống.' });
      }
      game.name = name.trim();
    }

    if (release_date !== undefined) game.release_date = release_date;
    if (about !== undefined) game.about = about;
    if (description !== undefined) game.description = description;
    if (header_img !== undefined) game.header_img = header_img;
    if (supported_languages !== undefined) game.supported_languages = supported_languages;
    if (developer !== undefined) game.developer = developer;
    if (publisher !== undefined) game.publisher = publisher;
    if (user_score !== undefined) game.user_score = user_score;

    if (price_raw !== undefined || is_free !== undefined) {
      const numericPrice = Math.max(0, Number(price_raw ?? game.price_raw) || 0);
      const isFreeFlag = is_free !== undefined ? Boolean(is_free) : numericPrice === 0;
      game.is_free = isFreeFlag;
      game.price_raw = isFreeFlag ? 0 : numericPrice;
      if (price !== undefined && price.trim()) {
        game.price = price.trim();
      } else {
        game.price = isFreeFlag ? 'Miễn phí' : `${game.price_raw.toLocaleString('vi-VN')}₫`;
      }
    } else if (price !== undefined) {
      game.price = price;
    }

    const cleanArray = (arr) =>
      [...new Set(arr.map((item) => String(item).trim()).filter(Boolean))];

    if (Array.isArray(categories)) game.categories = cleanArray(categories);
    if (Array.isArray(tags)) game.tags = cleanArray(tags);
    if (Array.isArray(screenshots)) game.screenshots = cleanArray(screenshots);

    await game.save();

    res.json({
      success: true,
      message: 'Cập nhật thông tin game thành công.',
      data: game,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/games/:id', async (req, res) => {
  try {
    const game = await findGameByParam(req.params.id);
    if (!game) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy game.' });
    }

    await Game.deleteOne({ _id: game._id });
    // Dọn dẹp reference ở User nếu có
    await User.updateMany(
      { $or: [{ purchasedGames: game.id }, { excludedGames: game.id }] },
      { $pull: { purchasedGames: game.id, excludedGames: game.id } }
    );

    res.json({
      success: true,
      message: `Đã xóa game "${game.name}".`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================================
// 3. QUẢN LÝ DANH MỤC & TAGS
// ============================================================
router.get('/categories', async (req, res) => {
  try {
    // Tự động đồng bộ lần đầu nếu collection Category đang rỗng
    const existingCount = await Category.countDocuments();
    if (existingCount === 0) {
      await syncCategoriesFromGames();
    }

    const type = req.query.type || 'all';
    const search = (req.query.search || '').trim();

    const query = {};
    if (type === 'category' || type === 'tag') {
      query.type = type;
    }
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const [items, catCounts, tagCounts] = await Promise.all([
      Category.find(query).sort({ type: 1, name: 1 }),
      Game.aggregate([
        { $unwind: '$categories' },
        { $group: { _id: '$categories', count: { $sum: 1 } } },
      ]),
      Game.aggregate([
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
      ]),
    ]);

    const catMap = new Map(catCounts.map((c) => [c._id, c.count]));
    const tagMap = new Map(tagCounts.map((t) => [t._id, t.count]));

    const enriched = items.map((item) => ({
      ...item.toObject(),
      gameCount:
        item.type === 'category' ? catMap.get(item.name) || 0 : tagMap.get(item.name) || 0,
    }));

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/categories/sync', async (req, res) => {
  try {
    const syncedOps = await syncCategoriesFromGames();
    res.json({
      success: true,
      message: `Đã đồng bộ danh mục và tags từ dữ liệu game (${syncedOps} mục được kiểm tra).`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const { name, type = 'category', description = '', isActive = true } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Tên danh mục/tag không được để trống.' });
    }
    if (!['category', 'tag'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Loại phải là "category" hoặc "tag".' });
    }

    const cleanName = name.trim();
    const slug = toSlug(cleanName);
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Tên danh mục không hợp lệ.' });
    }

    const duplicate = await Category.findOne({ slug, type });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `${type === 'category' ? 'Danh mục' : 'Tag'} "${cleanName}" đã tồn tại.`,
      });
    }

    const created = await Category.create({
      name: cleanName,
      slug,
      type,
      description: description.trim(),
      isActive: Boolean(isActive),
    });

    res.status(201).json({
      success: true,
      message: 'Tạo danh mục thành công.',
      data: created,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/categories/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
    }

    const { name, description, isActive } = req.body;
    const oldName = category.name;

    if (name !== undefined && name.trim()) {
      const cleanName = name.trim();
      const newSlug = toSlug(cleanName);
      if (!newSlug) {
        return res.status(400).json({ success: false, message: 'Tên danh mục không hợp lệ.' });
      }

      const duplicate = await Category.findOne({
        slug: newSlug,
        type: category.type,
        _id: { $ne: category._id },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Tên "${cleanName}" đã tồn tại trong cùng nhóm.`,
        });
      }

      category.name = cleanName;
      category.slug = newSlug;

      // Đồng bộ đổi tên sang tất cả game đang sử dụng
      if (oldName !== cleanName) {
        const field = category.type === 'category' ? 'categories' : 'tags';
        await Game.updateMany(
          { [field]: oldName },
          { $set: { [`${field}.$`]: cleanName } }
        );
      }
    }

    if (description !== undefined) category.description = description.trim();
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();

    res.json({
      success: true,
      message: 'Cập nhật danh mục thành công.',
      data: category,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
    }

    const field = category.type === 'category' ? 'categories' : 'tags';
    await Game.updateMany(
      { [field]: category.name },
      { $pull: { [field]: category.name } }
    );
    await Category.deleteOne({ _id: category._id });

    res.json({
      success: true,
      message: `Đã xóa "${category.name}" khỏi hệ thống và các game liên quan.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================================
// 4. QUẢN LÝ TÀI KHOẢN USER & ADMIN + PHÂN QUYỀN
// ============================================================
const isPrivilegedRole = (role) => role === 'admin' || role === 'superadmin';

router.get('/users', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const search = (req.query.search || '').trim();
    const roleFilter = req.query.role || 'all';
    const statusFilter = req.query.status || 'all';

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { customId: { $regex: search, $options: 'i' } },
      ];
    }

    if (roleFilter === 'user') {
      query.$and = [...(query.$and || []), { $or: [{ role: 'user' }, { role: { $exists: false } }] }];
    } else if (roleFilter === 'staff') {
      query.role = { $in: ['admin', 'superadmin'] };
    } else if (['admin', 'superadmin'].includes(roleFilter)) {
      query.role = roleFilter;
    }

    if (statusFilter === 'active') {
      query.$and = [...(query.$and || []), { $or: [{ isActive: true }, { isActive: { $exists: false } }] }];
    } else if (statusFilter === 'locked') {
      query.isActive = false;
    }

    const [users, totalUsers] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      currentPage: page,
      totalPages: Math.max(1, Math.ceil(totalUsers / limit)),
      totalUsers,
      data: users.map((u) => ({
        ...u.toObject(),
        role: u.role || 'user',
        isActive: u.isActive !== false,
      })),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/users', async (req, res) => {
  try {
    const { name, email, password, role = 'user', customId, isActive = true } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ Tên, Email và Mật khẩu.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }
    if (!['user', 'admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ.' });
    }

    // Chỉ superadmin mới được tạo tài khoản admin hoặc superadmin
    if (isPrivilegedRole(role) && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Super Admin mới có quyền tạo tài khoản quản trị (Admin/Super Admin).',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Email này đã được sử dụng.' });
    }

    let cleanCustomId;
    if (customId && customId.trim()) {
      cleanCustomId = customId.trim();
      const dupId = await User.findOne({ customId: cleanCustomId });
      if (dupId) {
        return res.status(400).json({ success: false, message: 'Custom ID này đã tồn tại.' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      customId: cleanCustomId,
      isActive: Boolean(isActive),
    });

    const userObj = created.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      message: 'Tạo tài khoản thành công.',
      data: userObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    const targetRole = targetUser.role || 'user';
    const actorIsSuperAdmin = req.user.role === 'superadmin';
    const isSelf = targetUser._id.equals(req.user._id);

    // Admin thường không thể chỉnh sửa Admin hoặc Super Admin khác
    if (isPrivilegedRole(targetRole) && !actorIsSuperAdmin && !isSelf) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Super Admin mới có quyền chỉnh sửa tài khoản Admin.',
      });
    }

    const { name, customId, avatar, role, isActive, password } = req.body;

    if (role !== undefined && role !== targetRole) {
      if (!['user', 'admin', 'superadmin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ.' });
      }
      if (!actorIsSuperAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Chỉ Super Admin mới có quyền thay đổi vai trò tài khoản.',
        });
      }
      if (isSelf) {
        return res.status(400).json({
          success: false,
          message: 'Bạn không thể tự thay đổi vai trò của chính mình.',
        });
      }
      if (targetRole === 'superadmin' && role !== 'superadmin') {
        const superCount = await User.countDocuments({ role: 'superadmin', isActive: { $ne: false } });
        if (superCount <= 1) {
          return res.status(400).json({
            success: false,
            message: 'Hệ thống phải có ít nhất 1 tài khoản Super Admin đang hoạt động.',
          });
        }
      }
      targetUser.role = role;
    }

    if (isActive !== undefined && Boolean(isActive) !== (targetUser.isActive !== false)) {
      if (isSelf && !isActive) {
        return res.status(400).json({
          success: false,
          message: 'Bạn không thể tự khóa tài khoản của chính mình.',
        });
      }
      if (targetRole === 'superadmin' && !isActive) {
        const superCount = await User.countDocuments({ role: 'superadmin', isActive: { $ne: false } });
        if (superCount <= 1) {
          return res.status(400).json({
            success: false,
            message: 'Không thể khóa tài khoản Super Admin duy nhất còn lại.',
          });
        }
      }
      targetUser.isActive = Boolean(isActive);
    }

    if (name !== undefined && name.trim()) {
      targetUser.name = name.trim();
    }

    if (customId !== undefined) {
      const cleanCustomId = customId.trim();
      if (cleanCustomId) {
        const existingId = await User.findOne({
          customId: cleanCustomId,
          _id: { $ne: targetUser._id },
        });
        if (existingId) {
          return res.status(400).json({ success: false, message: 'Custom ID này đã được sử dụng.' });
        }
        targetUser.customId = cleanCustomId;
      } else {
        targetUser.customId = undefined;
      }
    }

    if (avatar !== undefined && avatar.trim()) {
      targetUser.avatar = avatar.trim();
    }

    if (password && password.trim()) {
      if (password.trim().length < 6) {
        return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
      }
      const salt = await bcrypt.genSalt(10);
      targetUser.password = await bcrypt.hash(password.trim(), salt);
    }

    await targetUser.save();

    const updatedObj = targetUser.toObject();
    delete updatedObj.password;

    res.json({
      success: true,
      message: 'Cập nhật tài khoản thành công.',
      data: {
        ...updatedObj,
        role: updatedObj.role || 'user',
        isActive: updatedObj.isActive !== false,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    const targetRole = targetUser.role || 'user';
    if (isPrivilegedRole(targetRole) && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Super Admin mới có quyền khóa/mở khóa tài khoản Admin.',
      });
    }

    if (targetUser._id.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự khóa tài khoản của chính mình.',
      });
    }

    const nextStatus =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : targetUser.isActive === false;

    if (targetRole === 'superadmin' && !nextStatus) {
      const superCount = await User.countDocuments({ role: 'superadmin', isActive: { $ne: false } });
      if (superCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Không thể khóa tài khoản Super Admin duy nhất.',
        });
      }
    }

    targetUser.isActive = nextStatus;
    await targetUser.save();

    res.json({
      success: true,
      message: nextStatus ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.',
      data: { id: targetUser._id, isActive: targetUser.isActive },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/users/:id/role', requireSuperAdmin, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ.' });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    if (targetUser._id.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự thay đổi vai trò của chính mình.',
      });
    }

    if (targetUser.role === 'superadmin' && role !== 'superadmin') {
      const superCount = await User.countDocuments({ role: 'superadmin', isActive: { $ne: false } });
      if (superCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Hệ thống phải giữ lại ít nhất 1 Super Admin.',
        });
      }
    }

    targetUser.role = role;
    await targetUser.save();

    res.json({
      success: true,
      message: `Đã cập nhật vai trò thành "${role}".`,
      data: { id: targetUser._id, role: targetUser.role },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    if (targetUser._id.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự xóa tài khoản của chính mình.',
      });
    }

    const targetRole = targetUser.role || 'user';
    if (isPrivilegedRole(targetRole) && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Chỉ Super Admin mới có quyền xóa tài khoản Admin.',
      });
    }

    if (targetRole === 'superadmin') {
      const superCount = await User.countDocuments({ role: 'superadmin' });
      if (superCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Không thể xóa tài khoản Super Admin duy nhất.',
        });
      }
    }

    await User.deleteOne({ _id: targetUser._id });

    res.json({
      success: true,
      message: `Đã xóa tài khoản "${targetUser.email}".`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
