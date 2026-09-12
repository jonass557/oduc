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
    address: z.string().min(5, 'L\'adresse est requise'),
    city: z.string().optional().default(''),
    notes: z.string().max(1000).optional().default(''),
  }),
  items: z.array(orderItemSchema).min(1, 'Le panier est vide'),
  shippingFee: z.number().min(0).optional().default(0),
  paymentMethod: z.enum(['mobile_money', 'cash_on_delivery']),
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

export const paramsSchema = z.object({ id: idField });