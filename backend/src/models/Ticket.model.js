import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le nom du ticket est requis'],
      trim: true,
      maxlength: [140, 'Le nom est trop long'],
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
    },
    concertTitle: {
      type: String,
      trim: true,
      maxlength: [140, 'Le titre du concert est trop long'],
      default: 'Concert Oduc Live',
    },
    tier: {
      type: String,
      trim: true,
      maxlength: [60, 'La catégorie est trop longue'],
      default: 'Standard',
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
    price: {
      type: Number,
      required: [true, 'Le prix est requis'],
      min: [0, 'Le prix ne peut pas être négatif'],
    },
    quantity: {
      type: Number,
      required: [true, 'La quantité disponible est requise'],
      min: [0, 'La quantité ne peut pas être négative'],
      default: 100,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    pdfUrl: {
      type: String,
      default: '',
      trim: true,
    },
    pdfName: {
      type: String,
      default: '',
      trim: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

ticketSchema.pre('validate', function () {
  if (!this.slug && this.title) {
    const base = this.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const suffix = Math.random().toString(36).slice(2, 6);
    this.slug = `${base || 'ticket'}-${suffix}`;
  }
});

ticketSchema.index({ title: 'text', concertTitle: 'text', description: 'text' });

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
