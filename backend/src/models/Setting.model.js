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
    site: {
      logoUrl: { type: String, trim: true, default: '' },
      whatsappNumber: { type: String, trim: true, default: '' },
      contactEmail: { type: String, trim: true, lowercase: true, default: 'contact@oduc.com' },
      address: { type: String, trim: true, default: 'Abidjan, Côte d’Ivoire' },
      hours: { type: String, trim: true, default: 'Lun – Sam : 8h – 18h' },
      contactDestination: {
        type: String,
        enum: ['whatsapp', 'email', 'both'],
        default: 'email',
      },
    },
    ikeepay: {
      enabled: { type: Boolean, default: false },
      publicKey: { type: String, trim: true, default: '' },
      secretKey: { type: String, trim: true, default: '' },
      currency: { type: String, trim: true, uppercase: true, default: 'XOF' },
    },
    sebpay: {
      enabled: { type: Boolean, default: false },
      publicKey: { type: String, trim: true, default: '' },
      secretKey: { type: String, trim: true, default: '' },
      webhookSecret: { type: String, trim: true, default: '' },
      currency: { type: String, trim: true, uppercase: true, default: 'XOF' },
    },
    seedMeta: {
      initialSeeded: { type: Boolean, default: false },
      concertSeeded: { type: Boolean, default: false },
      homeBannersSeeded: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;
