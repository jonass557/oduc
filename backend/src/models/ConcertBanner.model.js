import mongoose from 'mongoose';

const concertBannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le titre de la bannière est requis'],
      trim: true,
      maxlength: [140, 'Le titre est trop long'],
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [500, 'Le sous-titre est trop long'],
      default: '',
    },
    eventDate: {
      type: String,
      trim: true,
      maxlength: [120, 'La date est trop longue'],
      default: '',
    },
    venue: {
      type: String,
      trim: true,
      maxlength: [160, 'Le lieu est trop long'],
      default: '',
    },
    fileUrl: {
      type: String,
      required: [true, 'Le fichier publicitaire ou la bannière est requis'],
      trim: true,
    },
    fileType: {
      type: String,
      enum: ['image', 'video', 'pdf'],
      default: 'image',
    },
    ctaText: {
      type: String,
      trim: true,
      maxlength: [60, 'Le texte du bouton est trop long'],
      default: 'Acheter un ticket',
    },
    ctaLink: {
      type: String,
      trim: true,
      maxlength: [250, 'Le lien est trop long'],
      default: '',
    },
    placement: {
      type: String,
      enum: ['home', 'tickets'],
      default: 'tickets',
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

const ConcertBanner = mongoose.model('ConcertBanner', concertBannerSchema);
export default ConcertBanner;
