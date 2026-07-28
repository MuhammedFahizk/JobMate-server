import { Types } from 'mongoose';
import { Testimonial } from '../models/Testimonial.model.js';

// Admin table needs everything except the mongoose version key.
const ADMIN_PROJECTION = '-__v';

// Homepage never gets admin-only fields (isActive, displayOrder, createdBy, etc).
const PUBLIC_PROJECTION = 'name designation location avatar review rating featured';

export const testimonialRepository = {
  create(data) {
    return Testimonial.create(data);
  },

  findById(id) {
    return Testimonial.findById(id, ADMIN_PROJECTION).lean();
  },

  async findAllAdmin(params) {
    const filter = {};
    if (params.search) {
      filter.name = { $regex: params.search, $options: 'i' };
    }
    const skip = (params.page - 1) * params.limit;

    const [items, total] = await Promise.all([
      Testimonial.find(filter, ADMIN_PROJECTION)
        .sort({ displayOrder: 1 })
        .skip(skip)
        .limit(params.limit)
        .lean(),
      Testimonial.countDocuments(filter),
    ]);

    return { items, total };
  },

  // Single query, capped at 6, only the fields the homepage renders.
  findPublic(limit = 6) {
    return Testimonial.find({ isActive: true }, PUBLIC_PROJECTION)
      .sort({ featured: -1, displayOrder: 1 })
      .limit(limit)
      .lean();
  },

  updateById(id, data) {
    return Testimonial.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true, projection: ADMIN_PROJECTION }).lean();
  },

  deleteById(id) {
    return Testimonial.findByIdAndDelete(id).lean();
  },

  bulkReorder(items) {
    const ops = items.map((item) => ({
      updateOne: {
        filter: { _id: new Types.ObjectId(item.id) },
        update: { $set: { displayOrder: item.displayOrder } },
      },
    }));
    return Testimonial.bulkWrite(ops);
  },

  async getMaxDisplayOrder() {
    const last = await Testimonial.findOne({}, 'displayOrder').sort({ displayOrder: -1 }).lean();
    return last?.displayOrder ?? -1;
  },
};