import { z } from 'zod';

const slugField = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug invalide')
  .optional();

const idField = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Identifiant invalide');

export const registerSchema = z.object({
  firstName: z.string().min(2, 'Le prénom doit faire au moins 2 caractères').max(60),
  lastName: z.string().min(2, 'Le nom doit faire au moins 2 caractères').max(60),
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Le mot de passe doit faire au moins 6 caractères').max(100),
  phone: z.string().max(30).optional().default(''),
  avatar: z.string().max(500).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

export const serviceSchema = z.object({
  name: z.string().min(2, 'Le nom doit faire au moins 2 caractères').max(100),
  slug: slugField,
  description: z.string().min(10, 'La description est trop courte'),
  shortDescription: z.string().max(200).optional().default(''),
  price: z.number().min(0).optional().default(0),
  isPriceOnRequest: z.boolean().optional().default(false),
  image: z.string().optional().default(''),
  gallery: z.array(z.string()).optional().default([]),
  pdfUrl: z.string().max(1000).optional().default(''),
  pdfName: z.string().max(255).optional().default(''),
  isActive: z.boolean().optional().default(true),
  order: z.number().int().min(0).optional().default(0),
});

export const serviceUpdateSchema = serviceSchema.partial();

export const categorySchema = z.object({
  name: z.string().min(2, 'Le nom doit faire au moins 2 caractères').max(80),
  slug: slugField,
  description: z.string().max(500).optional().default(''),
  image: z.string().optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const categoryUpdateSchema = categorySchema.partial();

export const productSchema = z.object({
  name: z.string().min(2, 'Le nom doit faire au moins 2 caractères').max(120),
  slug: slugField,
  description: z.string().min(10, 'La description est trop courte'),
  shortDescription: z.string().max(250).optional().default(''),
  category: idField,
  price: z.number().min(0, 'Le prix ne peut pas être négatif'),
  compareAtPrice: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).optional().default(0),
  image: z.string().optional().default(''),
  gallery: z.array(z.string()).optional().default([]),
  pdfUrl: z.string().max(1000).optional().default(''),
  pdfName: z.string().max(255).optional().default(''),
  isActive: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
});

export const productUpdateSchema = productSchema.partial();

export const orderItemSchema = z.object({
  product: idField,
  name: z.string().min(1),
  price: z.number().min(0),
  quantity: z.number().int().min(1),
  image: z.string().optional().default(''),
});

export const orderSchema = z.object({
  customer: z.object({
    fullName: z.string().min(2, 'Le nom complet est requis'),
    email: z.string().email('Email invalide'),
    phone: z.string().min(6, 'Le téléphone est requis'),
    address: z.string().optional().default('E-ticket numérique'),
    city: z.string().optional().default(''),
    notes: z.string().max(1000).optional().default(''),
  }),
  items: z.array(orderItemSchema).min(1, 'Le panier est vide'),
  shippingFee: z.number().min(0).optional().default(0),
  paymentMethod: z.enum(['ikeepay', 'online', 'sebpay', 'mobile_money', 'cash_on_delivery']),
  mobileMoneyOperator: z.enum(['mtn', 'orange', 'moov', 'wave', 'sebpay', 'ikeepay', 'online', '']).optional().default(''),
  mtnPhone: z.string().optional().default(''),
});

export const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
});

export const contactMessageSchema = z.object({
  name: z.string().min(2, 'Le nom est requis').max(120),
  email: z.string().email('Email invalide'),
  phone: z.string().max(30).optional().default(''),
  subject: z.string().min(3, 'Le sujet est requis').max(200),
  message: z.string().min(10, 'Le message doit faire au moins 10 caractères').max(5000),
});

export const contactMessageStatusSchema = z.object({
  status: z.enum(['new', 'read', 'replied', 'archived']),
});

export const concertBannerSchema = z.object({
  title: z.string().min(2, 'Le titre doit faire au moins 2 caractères').max(140),
  subtitle: z.string().max(500).optional().default(''),
  eventDate: z.string().max(120).optional().default(''),
  venue: z.string().max(160).optional().default(''),
  fileUrl: z.string().min(1, 'La bannière ou le fichier publicitaire est requis'),
  fileType: z.enum(['image', 'video', 'pdf']).optional().default('image'),
  ctaText: z.string().max(60).optional().default('Acheter un ticket'),
  ctaLink: z.string().max(250).optional().default(''),
  placement: z.enum(['home', 'tickets']).optional().default('tickets'),
  isPublished: z.boolean().optional().default(true),
  order: z.number().int().min(0).optional().default(0),
});

export const concertBannerUpdateSchema = concertBannerSchema.partial();

export const ticketSchema = z.object({
  title: z.string().min(2, 'Le nom du ticket doit faire au moins 2 caractères').max(140),
  slug: slugField,
  concertTitle: z.string().max(140).optional().default('Concert Oduc Live'),
  tier: z.string().max(60).optional().default('Standard'),
  eventDate: z.string().max(120).optional().default(''),
  venue: z.string().max(160).optional().default(''),
  price: z.number().min(0, 'Le prix ne peut pas être négatif'),
  quantity: z.number().int().min(0, 'La quantité ne peut pas être négative').optional().default(100),
  description: z.string().max(2000).optional().default(''),
  image: z.string().optional().default(''),
  pdfUrl: z.string().max(1000).optional().default(''),
  pdfName: z.string().max(255).optional().default(''),
  isPublished: z.boolean().optional().default(false),
});

export const ticketUpdateSchema = ticketSchema.partial();

export const publishToggleSchema = z.object({
  isPublished: z.boolean().optional(),
});

export const ticketPurchaseSchema = z
  .object({
    quantity: z.number().int().min(1, 'Quantité minimale : 1').max(20, 'Maximum 20 tickets par achat'),
    paymentMethod: z.enum(['ikeepay', 'online', 'sebpay', 'mobile_money']).optional().default('mobile_money'),
    mobileMoneyOperator: z.enum(['mtn', 'orange', 'moov', 'wave', 'ikeepay', 'online', 'sebpay']).optional().default('mtn'),
    mobileMoneyPhone: z.string().max(30).optional().default(''),
    buyer: z.object({
      fullName: z.string().min(2, 'Nom complet requis').max(120),
      email: z.string().email('Email invalide'),
      phone: z.string().min(6, 'Téléphone requis').max(30),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === 'mobile_money' && (!data.mobileMoneyPhone || data.mobileMoneyPhone.trim().length < 6)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Numéro Mobile Money requis',
        path: ['mobileMoneyPhone'],
      });
    }
  });

export const ticketOrderStatusSchema = z.object({
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'cancelled']),
});

export const ikeepaySettingsSchema = z.object({
  enabled: z.boolean().optional(),
  publicKey: z.string().max(250).optional().default(''),
  secretKey: z.string().max(250).optional().default(''),
  currency: z.string().min(3).max(5).optional().default('XOF'),
});

export const ikeepayVerifySchema = z.object({
  orderId: z.string().min(2, 'Identifiant de commande requis').max(100),
  reference: z.string().max(150).optional().default(''),
  gatewayConfirmed: z.boolean().optional().default(false),
});

export const sebpaySettingsSchema = z.object({
  enabled: z.boolean().optional(),
  disableIkeepay: z.boolean().optional(),
  publicKey: z.string().max(250).optional().default(''),
  secretKey: z.string().max(250).optional().default(''),
  webhookSecret: z.string().max(250).optional().default(''),
  currency: z.string().min(3).max(5).optional().default('XOF'),
});

export const sebpaySessionSchema = z.object({
  orderId: z.string().min(2, 'Identifiant de commande requis').max(100),
  origin: z.string().max(300).optional().default(''),
});

export const sebpayVerifySchema = z.object({
  checkoutSessionId: z.string().max(150).optional().default(''),
  orderId: z.string().max(100).optional().default(''),
});

export const smtpSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  host: z.string().max(250).optional().default(''),
  port: z.coerce.number().int().min(1).max(65535).optional().default(587),
  secure: z.boolean().optional().default(false),
  user: z.string().max(250).optional().default(''),
  pass: z.string().max(250).optional().default(''),
  fromName: z.string().max(120).optional().default('Oduc Billetterie'),
  fromEmail: z.string().max(200).optional().default(''),
});

export const siteSettingsSchema = z.object({
  logoUrl: z.string().max(500).optional().default(''),
  whatsappNumber: z.string().max(30).optional().default(''),
  contactEmail: z.string().email('Email de contact invalide').optional().default('contact@oduc.com'),
  address: z.string().max(250).optional().default('Abidjan, Côte d’Ivoire'),
  hours: z.string().max(120).optional().default('Lun – Sam : 8h – 18h'),
  contactDestination: z.enum(['whatsapp', 'email', 'both']).optional().default('email'),
});

export const paramsSchema = z.object({ id: idField });