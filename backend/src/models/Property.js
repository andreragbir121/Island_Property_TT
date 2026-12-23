import mongoose from 'mongoose';

export const REGIONS = ['Port of Spain', 'San Fernando', 'Siparia', 'Chaguanas', 'Point Fortin', 'Princes Town', 'Diego Martin', 'Arima', 'Tobago'];
export const PROPERTY_TYPES = ['Apartment', 'House', 'Townhouse', 'Commercial'];

const propertySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Property name is required'],
      trim: true,
      maxlength: [100, 'Property name cannot exceed 100 characters'],
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      maxlength: [200, 'Address cannot exceed 200 characters'],
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      enum: REGIONS,
    },
    type: {
      type: String,
      required: [true, 'Property type is required'],
      enum: PROPERTY_TYPES,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Manager ID is required'],
    },
  },
  { timestamps: true }
);

export default mongoose.model('Property', propertySchema);