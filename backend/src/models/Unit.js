import mongoose from 'mongoose';

const unitSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
    },
    unitNumber: {
      type: String,
      required: [true, 'Unit number is required'],
      trim: true,
      maxlength: [20, 'Unit number cannot exceed 20 characters'],
    },
    bedrooms: {
      type: Number,
      required: [true, 'Bedrooms count is required'],
      min: [0, 'Bedrooms cannot be negative'],
      max: [10, 'Bedrooms cannot exceed 10'],
    },
    bathrooms: {
      type: Number,
      required: [true, 'Bathrooms count is required'],
      min: [0, 'Bathrooms cannot be negative'],
      max: [10, 'Bathrooms cannot exceed 10'],
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: [0.01, 'Monthly rent must be greater than 0'],
    },
    status: {
      type: String,
      enum: ['Vacant', 'Occupied', 'Under Maintenance'],
      default: 'Vacant',
    },
  },
  { timestamps: true }
);

unitSchema.index({ propertyId: 1, unitNumber: 1 }, { unique: true });

export default mongoose.model('Unit', unitSchema);