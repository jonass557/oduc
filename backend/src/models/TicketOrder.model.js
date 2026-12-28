import mongoose from 'mongoose';

const ticketOrderSchema = new mongoose.Schema(
  {
    ticketCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    ticketSnapshot: {
      title: { type: String, required: true },
      tier: { type: String, default: 'Standard' },
      concertTitle: { type: String, default: '' },
      eventDate: { type: String, default: '' },
      venue: { type: String, default: '' },
      price: { type: Number, required: true, min: 0 },
      image: { type: String, default: '' },
      pdfUrl: { type: String, default: '' },
      pdfName: { type: String, default: '' },
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    buyer: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['mobile_money', 'ikeepay', 'sebpay'],
      default: 'mobile_money',
    },
    mobileMoneyOperator: {
      type: String,
      enum: ['mtn', 'orange', 'moov', 'wave', 'ikeepay', 'sebpay', ''],
      default: '',
    },
    mobileMoneyPhone: {
      type: String,
      trim: true,
      default: '',
    },
    paymentReference: {
      type: String,
      trim: true,
      default: '',
    },
    ikeepayRef: {
      type: String,
      trim: true,
      default: '',
    },
    sebpaySessionId: {
      type: String,
      trim: true,
      default: '',
    },
    sebpayTransactionId: {
      type: String,
      trim: true,
      default: '',
    },
    sebpayEventId: {
      type: String,
      trim: true,
      default: '',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'cancelled'],
      default: 'paid',
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    emailSentAt: {
      type: Date,
      default: null,
    },
    emailError: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const TicketOrder = mongoose.model('TicketOrder', ticketOrderSchema);
export default TicketOrder;
