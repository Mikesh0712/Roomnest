import jwt from 'jsonwebtoken';
import { ForumPost } from '../models/ForumPost.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { escapeRegex } from '../utils/sanitize.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { responseCache } from '../utils/cache.js';

const tryAttachUser = async (req) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'roomnest_super_secret_jwt_key_prod_2026_india';
    const decoded = jwt.verify(token, secret);
    if (!decoded?.id) return null;
    return await User.findById(decoded.id).select('_id name role verificationStatus').lean();
  } catch {
    return null;
  }
};

export const getForumPosts = async (req, res, next) => {
  try {
    const { city, locality, type, genderPref, search } = req.query;
    const cacheKey = `forum:${JSON.stringify({ city: city || '', locality: locality || '', type: type || '', genderPref: genderPref || '', search: search || '' })}`;
    const cached = responseCache.get(cacheKey);
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    if (cached) {
      return sendSuccess(res, 200, 'Forum posts retrieved', cached, { total: cached.length, cached: true });
    }

    const query = {};

    if (city && city !== 'All') {
      query.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
    }
    if (locality && locality !== 'All') {
      query.locality = new RegExp(escapeRegex(locality), 'i');
    }
    if (type && type !== 'All') {
      query.type = type;
    }
    if (genderPref && genderPref !== 'All') {
      query.genderPref = new RegExp(escapeRegex(genderPref), 'i');
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [
        { userName: rx },
        { role: rx },
        { city: rx },
        { locality: rx },
        { description: rx },
        { sharingType: rx }
      ];
    }

    const posts = await ForumPost.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const formatted = posts.map(p => ({
      ...p,
      id: String(p._id),
      postedAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Recently'
    }));

    responseCache.set(cacheKey, formatted, 30000);
    return sendSuccess(res, 200, 'Forum posts retrieved', formatted, { total: formatted.length });
  } catch (error) {
    next(error);
  }
};

export const createForumPost = async (req, res, next) => {
  try {
    const authUser = await tryAttachUser(req);
    const data = req.body;

    const post = await ForumPost.create({
      author: authUser?._id,
      userName: data.userName,
      role: data.role || 'Student / Working Professional',
      city: data.city || 'India',
      locality: data.locality,
      type: data.type || 'looking',
      budget: Number(data.budget),
      sharingType: data.sharingType || 'Double Sharing',
      genderPref: data.genderPref || 'Any',
      description: data.description,
      amenitiesWanted: Array.isArray(data.amenitiesWanted) && data.amenitiesWanted.length > 0
        ? data.amenitiesWanted
        : ['WiFi', 'Clean Washroom'],
      contactPhone: data.contactPhone,
      contactWhatsapp: (data.contactWhatsapp || data.contactPhone).replace(/\D/g, ''),
      verified: Boolean(authUser)
    });

    const formatted = {
      ...post.toObject(),
      id: String(post._id),
      postedAt: 'Just now'
    };

    responseCache.delPrefix('forum:');
    return sendSuccess(res, 201, 'Roommate post saved to MongoDB', formatted);
  } catch (error) {
    next(error);
  }
};

export const deleteForumPost = async (req, res, next) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) {
      throw new ApiError(404, 'Forum post not found');
    }

    const isOwner = post.author && post.author.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'Access denied: You can only delete your own forum posts');
    }

    await post.deleteOne();
    responseCache.delPrefix('forum:');
    return sendSuccess(res, 200, 'Forum post deleted');
  } catch (error) {
    next(error);
  }
};
