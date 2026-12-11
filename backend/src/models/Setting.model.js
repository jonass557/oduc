import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: 'global',
    },
    ikeepay: {
      enabled: { type: Boolean, default: false },
      publicKey: { type: String, trim: true, default: '' },
      secretKey: { type: String, trim: true, default: '' },
      currency: { type: String, trim: true, uppercase: true, default: 'XOF' },
    },
  },
  { timestamps: true }
);

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;
