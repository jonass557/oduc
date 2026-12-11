import 'dotenv/config';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import User from '../src/models/User.model.js';
import Category from '../src/models/Category.model.js';
import Service from '../src/models/Service.model.js';
import Product from '../src/models/Product.model.js';
import Order from '../src/models/Order.model.js';
import ContactMessage from '../src/models/ContactMessage.model.js';
import ConcertBanner from '../src/models/ConcertBanner.model.js';
import Ticket from '../src/models/Ticket.model.js';
import Setting from '../src/models/Setting.model.js';
import { generateImages, slugify } from './seedImages.js';

/* -------------------------------------------------------------------------- */
/*  Données de démonstration                                                   */
/* -------------------------------------------------------------------------- */

const ADMIN = {
  firstName: 'Admin',
  lastName: 'Oduc',
  email: 'admin@oduc.com',
  password: 'admin123456',
  phone: '+225 07 00 00 00 00',
  role: 'admin',
};

const USERS = [
  {
    firstName: 'Awa',
    lastName: 'Traoré',
    email: 'awa.traore@example.com',
    password: 'client123456',
    phone: '+225 07 12 34 56 78',
    role: 'user',
  },
  {
    firstName: 'Jean',
    lastName: 'Kouassi',
    email: 'jean.kouassi@example.com',
    password: 'client123456',
    phone: '+225 05 98 76 54 32',
    role: 'user',
  },
  {
    firstName: 'Fatou',
    lastName: 'Diallo',
    email: 'fatou.diallo@example.com',
    password: 'client123456',
    phone: '+225 01 23 45 67 89',
    role: 'user',
  },
];

const CATEGORIES = [
  {
    name: 'Électronique & Gadgets',
    description: 'Accessoires et appareils électroniques pratiques au quotidien.',
  },
  {
    name: 'Mode & Accessoires',
    description: 'Vêtements, chaussures et accessoires tendance.',
  },
  {
    name: 'Beauté & Bien-être',
    description: 'Produits de soin, cosmétiques et bien-être.',
  },
  {
    name: 'Maison & Décoration',
    description: 'Objets utiles et décoratifs pour la maison.',
  },
  {
    name: 'Informatique & Bureautique',
    description: 'Matériel et accessoires pour le bureau et l’informatique.',
  },
  {
    name: 'Sport & Loisirs',
    description: 'Équipements et accessoires pour rester en forme.',
  },
];

const SERVICES = [
  {
    name: 'Conception de sites web',
    shortDescription: 'Création de sites vitrines et e-commerce modernes et responsives.',
    description:
      'Nous concevons des sites web professionnels sur mesure : vitrine, e-commerce, blog ou application métier. Design moderne, responsive, optimisé SEO et livraison rapide.',
    price: 150000,
    isPriceOnRequest: false,
    featured: true,
    order: 1,
  },
  {
    name: 'Marketing digital',
    shortDescription: 'Boostez votre visibilité sur les réseaux sociaux et Google.',
    description:
      'Stratégie de contenu, publicité ciblée (Meta, Google), gestion de communauté et référencement. Nous maximisons votre retour sur investissement.',
    price: 0,
    isPriceOnRequest: true,
    featured: true,
    order: 2,
  },
  {
    name: 'Livraison express',
    shortDescription: 'Livraison rapide de vos commandes à Abidjan et alentours.',
    description:
      'Livraison rapide et fiable de vos commandes en ligne. Suivi en temps réel et service client disponible 7j/7.',
    price: 2000,
    isPriceOnRequest: false,
    featured: false,
    order: 3,
  },
  {
    name: 'Assistance informatique',
    shortDescription: 'Dépannage, installation et maintenance de votre matériel.',
    description:
      'Installation de logiciels, dépannage informatique, sauvegarde de données et mise à niveau de votre équipement à domicile ou au bureau.',
    price: 10000,
    isPriceOnRequest: false,
    featured: false,
    order: 4,
  },
  {
    name: 'Création de logo & identité visuelle',
    shortDescription: 'Une image de marque forte, cohérente et mémorable.',
    description:
      'Logo professionnel, charte graphique, déclinaisons print et digital. Nous construisons une identité visuelle qui vous distingue durablement.',
    price: 75000,
    isPriceOnRequest: false,
    featured: true,
    order: 5,
  },
  {
    name: 'Développement d’applications mobiles',
    shortDescription: 'Applications Android et iOS sur mesure.',
    description:
      'Conception et développement d’applications mobiles performantes, de l’étude de besoins à la publication sur les stores, avec maintenance incluse.',
    price: 0,
    isPriceOnRequest: true,
    featured: false,
    order: 6,
  },
  {
    name: 'Community management',
    shortDescription: 'Animation de vos réseaux sociaux au quotidien.',
    description:
      'Création de contenus, planification des publications, modération et reporting mensuel pour faire grandir votre communauté.',
    price: 50000,
    isPriceOnRequest: false,
    featured: false,
    order: 7,
  },
  {
    name: 'Formation bureautique & digital',
    shortDescription: 'Montez en compétences avec nos formations pratiques.',
    description:
      'Formations Word, Excel, PowerPoint, outils collaboratifs et bonnes pratiques digitales, en présentiel ou à distance, pour particuliers et entreprises.',
    price: 25000,
    isPriceOnRequest: false,
    featured: false,
    order: 8,
  },
];

const PRODUCTS = [
  {
    name: 'Écouteurs Bluetooth Pro',
    shortDescription: 'Son immersif, réduction de bruit et autonomie 30h.',
    description:
      'Écouteurs sans fil avec réduction de bruit active, Bluetooth 5.3, étui de charge avec autonomie totale de 30 heures et micro intégré pour les appels.',
    price: 15000,
    compareAtPrice: 18000,
    stock: 25,
    sku: 'ELE-001',
    featured: true,
    category: 'Électronique & Gadgets',
  },
  {
    name: 'Montre connectée Fit',
    shortDescription: 'Suivi santé, notifications et 10 jours d’autonomie.',
    description:
      'Montre connectée avec suivi de la fréquence cardiaque, du sommeil et des activités sportives. Notifications d’appels et messages, étanche IP68.',
    price: 22000,
    compareAtPrice: 27000,
    stock: 15,
    sku: 'ELE-002',
    featured: true,
    category: 'Électronique & Gadgets',
  },
  {
    name: 'Enceinte Bluetooth XL',
    shortDescription: 'Son puissant 360° avec basses profondes.',
    description:
      'Enceinte portable avec son 360°, basses renforcées, résistante à l’eau et 12 heures de lecture. Parfaite pour vos soirées.',
    price: 25000,
    compareAtPrice: null,
    stock: 12,
    sku: 'ELE-003',
    featured: false,
    category: 'Électronique & Gadgets',
  },
  {
    name: 'Batterie externe 20000 mAh',
    shortDescription: 'Rechargez vos appareils partout, plusieurs fois.',
    description:
      'Power bank haute capacité 20000 mAh avec charge rapide 22,5 W, double USB et USB-C. Recharge un téléphone jusqu’à 4 fois.',
    price: 12000,
    compareAtPrice: 15000,
    stock: 40,
    sku: 'ELE-004',
    featured: true,
    category: 'Électronique & Gadgets',
  },
  {
    name: 'Câble USB-C tressé',
    shortDescription: 'Câble renforcé, charge rapide et transfert de données.',
    description:
      'Câble USB-C tressé en nylon, longueur 2 m, compatible charge rapide et transfert de données jusqu’à 480 Mbps. Très résistant.',
    price: 3000,
    compareAtPrice: null,
    stock: 80,
    sku: 'ELE-005',
    featured: false,
    category: 'Électronique & Gadgets',
  },
  {
    name: 'Support téléphone voiture',
    shortDescription: 'Fixation magnétique stable et réglable.',
    description:
      'Support de téléphone magnétique pour tableau de bord ou grille d’aération, rotation 360° et fixation robuste. Compatible tous smartphones.',
    price: 5000,
    compareAtPrice: 6500,
    stock: 35,
    sku: 'ELE-006',
    featured: false,
    category: 'Électronique & Gadgets',
  },
  {
    name: 'Sac à main cuir',
    shortDescription: 'Élégant, spacieux et fait pour durer.',
    description:
      'Sac à main en cuir synthétique premium avec plusieurs compartiments, fermeture éclair et anses renforcées. Idéal pour le bureau et les sorties.',
    price: 18000,
    compareAtPrice: 21000,
    stock: 20,
    sku: 'MOD-001',
    featured: true,
    category: 'Mode & Accessoires',
  },
  {
    name: 'Sneakers Urban',
    shortDescription: 'Confort et style au quotidien.',
    description:
      'Sneakers légères et respirantes, semelle amortissante et design urbain. Disponibles en plusieurs pointures.',
    price: 20000,
    compareAtPrice: null,
    stock: 18,
    sku: 'MOD-002',
    featured: false,
    category: 'Mode & Accessoires',
  },
  {
    name: 'Lunettes de soleil Vintage',
    shortDescription: 'Protection UV400 avec un style intemporel.',
    description:
      'Lunettes de soleil au style vintage, protection UV400, monture légère et résistante. Étui et chiffon inclus.',
    price: 8000,
    compareAtPrice: 10000,
    stock: 30,
    sku: 'MOD-003',
    featured: false,
    category: 'Mode & Accessoires',
  },
  {
    name: 'Montre classique homme',
    shortDescription: 'Élégance intemporelle, bracelet en acier.',
    description:
      'Montre à quartz avec boîtier acier inoxydable, cadran épuré, bracelet ajustable et étanchéité 3 ATM. Livrée en coffret.',
    price: 17000,
    compareAtPrice: 22000,
    stock: 14,
    sku: 'MOD-004',
    featured: true,
    category: 'Mode & Accessoires',
  },
  {
    name: 'Ceinture cuir premium',
    shortDescription: 'Cuir véritable et boucle en métal brossé.',
    description:
      'Ceinture en cuir véritable, boucle en métal brossé, finition soignée. Disponible en plusieurs tailles, idéale au quotidien.',
    price: 7000,
    compareAtPrice: null,
    stock: 26,
    sku: 'MOD-005',
    featured: false,
    category: 'Mode & Accessoires',
  },
  {
    name: 'Soin visage Éclat Naturel',
    shortDescription: 'Hydrate et illumine votre peau naturellement.',
    description:
      'Crème de soin à base d’ingrédients naturels : karité, aloès et vitamine E. Hydrate en profondeur et redonne de l’éclat dès les premières semaines.',
    price: 12000,
    compareAtPrice: null,
    stock: 40,
    sku: 'BEA-001',
    featured: true,
    category: 'Beauté & Bien-être',
  },
  {
    name: 'Huile capillaire croissante',
    shortDescription: 'Stimule la pousse et nourrit les cheveux.',
    description:
      'Mélange d’huiles naturelles (ricin, coco, avocat) qui stimule la pousse, réduit les cassures et nourrit le cuir chevelu.',
    price: 6000,
    compareAtPrice: 7500,
    stock: 35,
    sku: 'BEA-002',
    featured: false,
    category: 'Beauté & Bien-être',
  },
  {
    name: 'Coffret soins hydratants',
    shortDescription: 'Rituel complet pour une peau éclatante.',
    description:
      'Coffret comprenant nettoyant doux, sérum hydratant et crème de nuit. Une routine complète pour hydrater et protéger votre peau.',
    price: 19000,
    compareAtPrice: 24000,
    stock: 16,
    sku: 'BEA-003',
    featured: true,
    category: 'Beauté & Bien-être',
  },
  {
    name: 'Savon naturel au karité',
    shortDescription: 'Doux pour la peau, fabriqué à base de karité.',
    description:
      'Savon artisanal au beurre de karité, sans parabènes, adapté aux peaux sensibles. Mousse douce et parfum délicat.',
    price: 2500,
    compareAtPrice: null,
    stock: 60,
    sku: 'BEA-004',
    featured: false,
    category: 'Beauté & Bien-être',
  },
  {
    name: 'Diffuseur d’huiles essentielles',
    shortDescription: 'Parfume et assainit votre intérieur.',
    description:
      'Diffuseur à ultrasons avec veilleuse LED, 3 réglages de brume et arrêt automatique. Apaise l’esprit et purifie l’air.',
    price: 16000,
    compareAtPrice: null,
    stock: 10,
    sku: 'MAI-001',
    featured: true,
    category: 'Maison & Décoration',
  },
  {
    name: 'Lampe de chevet LED',
    shortDescription: 'Éclairage chaleureux et réglable.',
    description:
      'Lampe de chevet LED à intensité variable, température de couleur réglable et port USB intégré. Design épuré et moderne.',
    price: 13000,
    compareAtPrice: 16000,
    stock: 22,
    sku: 'MAI-002',
    featured: false,
    category: 'Maison & Décoration',
  },
  {
    name: 'Coussin décoratif',
    shortDescription: 'Touchez du confort et de la couleur.',
    description:
      'Coussin décoratif en velours doux, housse déhoussable et lavable, garnissage moelleux. Apporte une touche chaleureuse à votre intérieur.',
    price: 6500,
    compareAtPrice: null,
    stock: 45,
    sku: 'MAI-003',
    featured: false,
    category: 'Maison & Décoration',
  },
  {
    name: 'Tapis de salon',
    shortDescription: 'Confort et élégance pour votre séjour.',
    description:
      'Tapis de salon à fibres douces, motifs modernes et base antidérapante. Disponible en plusieurs dimensions.',
    price: 24000,
    compareAtPrice: 30000,
    stock: 8,
    sku: 'MAI-004',
    featured: true,
    category: 'Maison & Décoration',
  },
  {
    name: 'Clavier mécanique',
    shortDescription: 'Frappe précise et rétroéclairage RGB.',
    description:
      'Clavier mécanique compact avec switches réactifs, rétroéclairage RGB personnalisable et châssis aluminium. Idéal travail et gaming.',
    price: 21000,
    compareAtPrice: 26000,
    stock: 12,
    sku: 'INF-001',
    featured: true,
    category: 'Informatique & Bureautique',
  },
  {
    name: 'Souris sans fil ergonomique',
    shortDescription: 'Confort prolongé et précision au travail.',
    description:
      'Souris sans fil ergonomique, connexion 2,4 GHz et Bluetooth, résolution réglable et autonomie jusqu’à 12 mois.',
    price: 9000,
    compareAtPrice: null,
    stock: 33,
    sku: 'INF-002',
    featured: false,
    category: 'Informatique & Bureautique',
  },
  {
    name: 'Sac à dos ordinateur',
    shortDescription: 'Protection et organisation pour votre matériel.',
    description:
      'Sac à dos avec compartiment rembourré jusqu’à 15,6", port USB, plusieurs rangements et tissu déperlant. Confortable et élégant.',
    price: 15000,
    compareAtPrice: 18000,
    stock: 19,
    sku: 'INF-003',
    featured: false,
    category: 'Informatique & Bureautique',
  },
  {
    name: 'Tapis de yoga premium',
    shortDescription: 'Adhérence optimale et confort durable.',
    description:
      'Tapis de yoga antidérapant, épaisseur 6 mm, matériaux sans latex, avec sangle de transport. Idéal pour la pratique à domicile ou en salle.',
    price: 11000,
    compareAtPrice: null,
    stock: 24,
    sku: 'SPO-001',
    featured: true,
    category: 'Sport & Loisirs',
  },
  {
    name: 'Gourde isotherme 750ml',
    shortDescription: 'Garde vos boissons froides ou chaudes 12h.',
    description:
      'Gourde isotherme en acier inoxydable, capacité 750 ml, conserve la température pendant 12 heures. Sans BPA, étanche.',
    price: 5500,
    compareAtPrice: 7000,
    stock: 50,
    sku: 'SPO-002',
    featured: false,
    category: 'Sport & Loisirs',
  },
  {
    name: 'Corde à sauter pro',
    shortDescription: 'Entraînement cardio efficace partout.',
    description:
      'Corde à sauter réglable avec roulements à billes, poignées antidérapantes et câble en acier gainé. Pour tous les niveaux.',
    price: 4500,
    compareAtPrice: null,
    stock: 38,
    sku: 'SPO-003',
    featured: false,
    category: 'Sport & Loisirs',
  },
];

const ORDERS = [
  {
    orderNumber: 'OD-SEED-0001',
    userEmail: 'awa.traore@example.com',
    customer: {
      fullName: 'Awa Traoré',
      email: 'awa.traore@example.com',
      phone: '+225 07 12 34 56 78',
      address: 'Cocody, Riviera 3, près de la pharmacie',
      city: 'Abidjan',
      notes: 'Appeler avant la livraison.',
    },
    items: [
      { sku: 'ELE-002', quantity: 1 },
      { sku: 'BEA-001', quantity: 2 },
    ],
    shippingFee: 2000,
    status: 'delivered',
    paymentMethod: 'mobile_money',
    paymentStatus: 'paid',
    mtnPhone: '+225 07 12 34 56 78',
  },
  {
    orderNumber: 'OD-SEED-0002',
    userEmail: 'jean.kouassi@example.com',
    customer: {
      fullName: 'Jean Kouassi',
      email: 'jean.kouassi@example.com',
      phone: '+225 05 98 76 54 32',
      address: 'Yopougon, Niangon Sud, rue 12',
      city: 'Abidjan',
      notes: '',
    },
    items: [
      { sku: 'INF-001', quantity: 1 },
      { sku: 'INF-002', quantity: 1 },
      { sku: 'ELE-005', quantity: 2 },
    ],
    shippingFee: 2000,
    status: 'shipped',
    paymentMethod: 'cash_on_delivery',
    paymentStatus: 'pending',
    mtnPhone: '',
  },
  {
    orderNumber: 'OD-SEED-0003',
    userEmail: 'fatou.diallo@example.com',
    customer: {
      fullName: 'Fatou Diallo',
      email: 'fatou.diallo@example.com',
      phone: '+225 01 23 45 67 89',
      address: 'Marcory, Zone 4, immeuble Les Palmiers',
      city: 'Abidjan',
      notes: 'Livraison en fin de journée de préférence.',
    },
    items: [
      { sku: 'MAI-001', quantity: 1 },
      { sku: 'MAI-003', quantity: 2 },
    ],
    shippingFee: 0,
    status: 'processing',
    paymentMethod: 'mobile_money',
    paymentStatus: 'paid',
    mtnPhone: '+225 01 23 45 67 89',
  },
  {
    orderNumber: 'OD-SEED-0004',
    userEmail: 'awa.traore@example.com',
    customer: {
      fullName: 'Awa Traoré',
      email: 'awa.traore@example.com',
      phone: '+225 07 12 34 56 78',
      address: 'Cocody, Riviera 3, près de la pharmacie',
      city: 'Abidjan',
      notes: '',
    },
    items: [{ sku: 'MOD-004', quantity: 1 }],
    shippingFee: 2000,
    status: 'confirmed',
    paymentMethod: 'mobile_money',
    paymentStatus: 'pending',
    mtnPhone: '+225 07 12 34 56 78',
  },
  {
    orderNumber: 'OD-SEED-0005',
    userEmail: null,
    customer: {
      fullName: 'Moussa Bamba',
      email: 'moussa.bamba@example.com',
      phone: '+225 07 55 44 33 22',
      address: 'Bouaké, quartier Air France 2',
      city: 'Bouaké',
      notes: 'Commande passée sans compte.',
    },
    items: [
      { sku: 'SPO-001', quantity: 1 },
      { sku: 'SPO-002', quantity: 2 },
    ],
    shippingFee: 3000,
    status: 'pending',
    paymentMethod: 'cash_on_delivery',
    paymentStatus: 'pending',
    mtnPhone: '',
  },
  {
    orderNumber: 'OD-SEED-0006',
    userEmail: 'jean.kouassi@example.com',
    customer: {
      fullName: 'Jean Kouassi',
      email: 'jean.kouassi@example.com',
      phone: '+225 05 98 76 54 32',
      address: 'Yopougon, Niangon Sud, rue 12',
      city: 'Abidjan',
      notes: '',
    },
    items: [
      { sku: 'ELE-004', quantity: 1 },
      { sku: 'ELE-006', quantity: 1 },
    ],
    shippingFee: 2000,
    status: 'delivered',
    paymentMethod: 'mobile_money',
    paymentStatus: 'paid',
    mtnPhone: '+225 05 98 76 54 32',
  },
  {
    orderNumber: 'OD-SEED-0007',
    userEmail: 'fatou.diallo@example.com',
    customer: {
      fullName: 'Fatou Diallo',
      email: 'fatou.diallo@example.com',
      phone: '+225 01 23 45 67 89',
      address: 'Marcory, Zone 4, immeuble Les Palmiers',
      city: 'Abidjan',
      notes: 'Annulée par le client.',
    },
    items: [{ sku: 'MOD-001', quantity: 1 }],
    shippingFee: 2000,
    status: 'cancelled',
    paymentMethod: 'mobile_money',
    paymentStatus: 'refunded',
    mtnPhone: '+225 01 23 45 67 89',
  },
  {
    orderNumber: 'OD-SEED-0008',
    userEmail: null,
    customer: {
      fullName: 'Aïcha Koné',
      email: 'aicha.kone@example.com',
      phone: '+225 07 66 55 44 33',
      address: 'Treichville, avenue 16, non loin du marché',
      city: 'Abidjan',
      notes: 'Cadeau, emballage soigné svp.',
    },
    items: [
      { sku: 'BEA-003', quantity: 1 },
      { sku: 'BEA-002', quantity: 1 },
    ],
    shippingFee: 2000,
    status: 'pending',
    paymentMethod: 'cash_on_delivery',
    paymentStatus: 'pending',
    mtnPhone: '',
  },
];

const CONTACT_MESSAGES = [
  {
    name: 'Konan Yao',
    email: 'konan.yao@example.com',
    phone: '+225 07 11 22 33 44',
    subject: 'Demande de devis — site e-commerce',
    message:
      'Bonjour, je souhaite un devis pour la création d’une boutique en ligne de cosmétiques. Merci de me recontacter.',
    status: 'new',
  },
  {
    name: 'Mariam Cissé',
    email: 'mariam.cisse@example.com',
    phone: '+225 05 44 55 66 77',
    subject: 'Disponibilité d’un produit',
    message:
      'Bonjour, le tapis de salon est-il disponible en 200x300 ? Merci d’avance pour votre retour.',
    status: 'read',
  },
  {
    name: 'Ibrahim Touré',
    email: 'ibrahim.toure@example.com',
    phone: '',
    subject: 'Partenariat livraison',
    message:
      'Nous sommes une société de livraison basée à Abidjan et souhaitons proposer un partenariat avec Oduc.',
    status: 'replied',
  },
  {
    name: 'Sarah N’Guessan',
    email: 'sarah.nguessan@example.com',
    phone: '+225 01 98 76 54 32',
    subject: 'Question sur le paiement Mobile Money',
    message:
      'Bonjour, comment fonctionne exactement le paiement Mobile Money ? Est-ce sécurisé ?',
    status: 'new',
  },
  {
    name: 'Paul Adou',
    email: 'paul.adou@example.com',
    phone: '+225 07 33 22 11 00',
    subject: 'Suivi de commande',
    message: 'Ma commande OD-SEED-0005 n’est pas encore arrivée, pouvez-vous me donner un statut ?',
    status: 'archived',
  },
];

const HOME_BANNERS = [
  {
    title: 'Solutions Digitales & Services Sur Mesure',
    subtitle:
      'Conception de sites web, applications mobiles, identité visuelle et marketing digital pour propulser votre activité.',
    eventDate: 'Accompagnement personnalisé',
    venue: 'Équipe Oduc · Abidjan & à distance',
    fileType: 'image',
    ctaText: 'Découvrir nos services',
    ctaLink: '/services',
    placement: 'home',
    isPublished: true,
    order: 1,
  },
  {
    title: 'Boutique Oduc — Nouveautés & Offres',
    subtitle:
      'Électronique, informatique, mode, beauté et maison : des articles sélectionnés avec paiement Mobile Money ou à la livraison.',
    eventDate: 'Livraison rapide 24h – 72h',
    venue: 'Disponible partout en Côte d’Ivoire',
    fileType: 'image',
    ctaText: 'Explorer la boutique',
    ctaLink: '/boutique',
    placement: 'home',
    isPublished: true,
    order: 2,
  },
  {
    title: 'Besoin d’un devis ou d’une assistance ?',
    subtitle:
      'Discutez directement avec notre équipe via WhatsApp ou le formulaire de contact pour démarrer votre projet.',
    eventDate: 'Support réactif 7j/7',
    venue: 'Contact direct WhatsApp & Email',
    fileType: 'image',
    ctaText: 'Nous contacter',
    ctaLink: '/contact',
    placement: 'home',
    isPublished: true,
    order: 3,
  },
];

const CONCERT_BANNERS = [
  {
    title: 'Grand Concert Oduc Live 2026',
    subtitle:
      'Une soirée musicale exceptionnelle réunissant les meilleurs artistes live sur la grande scène d’Abidjan. Réservez vos places dès maintenant.',
    eventDate: 'Samedi 20 Décembre 2026 · 20h00',
    venue: 'Palais de la Culture, Treichville — Abidjan',
    fileType: 'image',
    ctaText: 'Réserver mon billet',
    placement: 'tickets',
    isPublished: true,
    order: 1,
  },
  {
    title: 'Pass VIP & Carré Or — Places Limitées',
    subtitle:
      'Profitez d’un accès prioritaire, d’un accueil personnalisé en espace lounge et d’une vue privilégiée face à la scène.',
    eventDate: 'Samedi 20 Décembre 2026 · Ouverture des portes 18h30',
    venue: 'Palais de la Culture, Abidjan',
    fileType: 'image',
    ctaText: 'Voir les Pass VIP',
    placement: 'tickets',
    isPublished: true,
    order: 2,
  },
  {
    title: 'Billetterie Officielle — Paiement Mobile',
    subtitle:
      'Achetez vos billets en quelques secondes par Mobile Money ou Ikeepay et recevez immédiatement votre code e-ticket.',
    eventDate: 'Disponible 24h/24 en ligne',
    venue: 'E-Ticket instantané sur votre Dashboard',
    fileType: 'image',
    ctaText: 'Acheter un billet',
    placement: 'tickets',
    isPublished: true,
    order: 3,
  },
];

const TICKETS = [
  {
    title: 'Pass Early Bird — Concert Oduc Live',
    concertTitle: 'Grand Concert Oduc Live 2026',
    tier: 'Early Bird',
    eventDate: 'Samedi 20 Décembre 2026 · 20h00',
    venue: 'Palais de la Culture, Abidjan',
    price: 5000,
    quantity: 150,
    description:
      'Tarif promotionnel d’ouverture donnant accès à la grande salle du concert. Places limitées.',
    isPublished: true,
  },
  {
    title: 'Pass Standard — Concert Oduc Live',
    concertTitle: 'Grand Concert Oduc Live 2026',
    tier: 'Standard',
    eventDate: 'Samedi 20 Décembre 2026 · 20h00',
    venue: 'Palais de la Culture, Abidjan',
    price: 10000,
    quantity: 250,
    description:
      'Accès complet à la fosse et aux gradins pour vivre toute l’ambiance du Grand Concert Oduc Live.',
    isPublished: true,
  },
  {
    title: 'Pass VIP Lounge — Concert Oduc Live',
    concertTitle: 'Grand Concert Oduc Live 2026',
    tier: 'VIP',
    eventDate: 'Samedi 20 Décembre 2026 · 20h00',
    venue: 'Palais de la Culture, Abidjan',
    price: 25000,
    quantity: 60,
    description:
      'Entrée coupe-file, placement privilégié face scène, accès au salon VIP et rafraîchissement offert.',
    isPublished: true,
  },
  {
    title: 'Pass VVIP Backstage — Concert Oduc Live',
    concertTitle: 'Grand Concert Oduc Live 2026',
    tier: 'VVIP',
    eventDate: 'Samedi 20 Décembre 2026 · 20h00',
    venue: 'Palais de la Culture, Abidjan',
    price: 50000,
    quantity: 20,
    description:
      'Expérience premium : accès backstage, loge privée, rencontre avec les artistes et service dédié.',
    isPublished: true,
  },
];

/* -------------------------------------------------------------------------- */
/*  Exécution                                                                  */
/* -------------------------------------------------------------------------- */

const ensureSeedAssets = () =>
  generateImages({
    products: PRODUCTS,
    services: SERVICES,
    banners: [...HOME_BANNERS, ...CONCERT_BANNERS],
    tickets: TICKETS,
  });

const seedData = async ({ onlyConcert = false, onlyHomeBanners = false } = {}) => {
  const images = ensureSeedAssets();
  console.log(
    `[Seed] Visuels générés : ${images.products + images.services + images.banners + images.tickets} (${images.dir})`
  );

  if (!onlyConcert && !onlyHomeBanners) {
    /* ------------------------------- Utilisateurs ------------------------------ */
    const existingUsers = await User.countDocuments();
    if (existingUsers === 0) {
      await User.create(ADMIN);
      console.log(`[Seed] Admin créé : ${ADMIN.email} / ${ADMIN.password}`);
    } else {
      const admin = await User.findOne({ email: ADMIN.email });
      if (!admin) {
        await User.create(ADMIN);
        console.log(`[Seed] Admin créé : ${ADMIN.email} / ${ADMIN.password}`);
      }
    }

    const userMap = new Map();
    for (const demo of USERS) {
      let user = await User.findOne({ email: demo.email });
      if (!user) {
        user = await User.create(demo);
      }
      userMap.set(demo.email, user._id);
    }

    /* -------------------------------- Catégories ------------------------------- */
    const categoryMap = new Map();
    for (const cat of CATEGORIES) {
      const existing = await Category.findOne({ name: cat.name });
      const doc = existing || (await Category.create(cat));
      categoryMap.set(cat.name, doc._id);
    }

    /* --------------------------------- Services -------------------------------- */
    let servicesCreated = 0;
    for (const service of SERVICES) {
      const existing = await Service.findOne({ slug: slugify(service.name) });
      if (!existing) {
        await Service.create(service);
        servicesCreated += 1;
      }
    }
    console.log(`[Seed] Services : ${servicesCreated} créés / ${SERVICES.length} au total`);

    /* --------------------------------- Produits -------------------------------- */
    let productsCreated = 0;
    for (const product of PRODUCTS) {
      const { category, ...rest } = product;
      const existing = await Product.findOne({ sku: product.sku });
      if (!existing) {
        await Product.create({ ...rest, category: categoryMap.get(category) });
        productsCreated += 1;
      }
    }
    console.log(`[Seed] Produits : ${productsCreated} créés / ${PRODUCTS.length} au total`);

    const productMap = new Map();
    const allProducts = await Product.find({ sku: { $in: PRODUCTS.map((p) => p.sku) } });
    for (const doc of allProducts) productMap.set(doc.sku, doc);

    /* -------------------------------- Commandes -------------------------------- */
    for (const order of ORDERS) {
      const existing = await Order.findOne({ orderNumber: order.orderNumber });
      if (existing) continue;

      const items = order.items
        .map(({ sku, quantity }) => {
          const product = productMap.get(sku);
          if (!product) return null;
          return {
            product: product._id,
            name: product.name,
            price: product.price,
            quantity,
            image: product.image || '',
          };
        })
        .filter(Boolean);

      if (items.length === 0) continue;

      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

      await Order.create({
        orderNumber: order.orderNumber,
        user: order.userEmail ? userMap.get(order.userEmail) || null : null,
        customer: order.customer,
        items,
        subtotal,
        shippingFee: order.shippingFee,
        total: subtotal + order.shippingFee,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        mtnPhone: order.mtnPhone,
      });
    }

    /* ---------------------------- Messages de contact -------------------------- */
    for (const message of CONTACT_MESSAGES) {
      const existing = await ContactMessage.findOne({ email: message.email, subject: message.subject });
      if (!existing) {
        await ContactMessage.create(message);
      }
    }
  }

  /* --------------------------- Bannières & Billets --------------------------- */
  let homeBannersCreated = 0;
  if (!onlyConcert || onlyHomeBanners) {
    for (const banner of HOME_BANNERS) {
      const existing = await ConcertBanner.findOne({ title: banner.title, placement: 'home' });
      if (!existing) {
        await ConcertBanner.create(banner);
        homeBannersCreated += 1;
      }
    }
  }

  let bannersCreated = 0;
  let ticketsCreated = 0;
  if (!onlyHomeBanners) {
    for (const banner of CONCERT_BANNERS) {
      const existing = await ConcertBanner.findOne({ title: banner.title });
      if (!existing) {
        await ConcertBanner.create(banner);
        bannersCreated += 1;
      } else if (!existing.placement) {
        existing.placement = 'tickets';
        await existing.save();
      }
    }

    for (const ticket of TICKETS) {
      const existing = await Ticket.findOne({ title: ticket.title });
      if (!existing) {
        await Ticket.create(ticket);
        ticketsCreated += 1;
      }
    }
  }

  await Setting.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        'seedMeta.initialSeeded': true,
        'seedMeta.concertSeeded': true,
        'seedMeta.homeBannersSeeded': true,
      },
    },
    { upsert: true }
  );

  console.log(
    `[Seed] Bannières accueil : ${homeBannersCreated} · Bannières billets : ${bannersCreated} · Billets : ${ticketsCreated}`
  );
};

const ensureDatabaseBootstrapped = async () => {
  ensureSeedAssets();
  const [userCount, setting] = await Promise.all([
    User.countDocuments(),
    Setting.findOne({ key: 'global' }).lean(),
  ]);

  if (userCount === 0 && !setting?.seedMeta?.initialSeeded) {
    console.log('[Bootstrap] Base vide détectée — injection des données initiales…');
    await seedData({ onlyConcert: false });
  } else {
    if (!setting?.seedMeta?.concertSeeded) {
      const [bannerCount, ticketCount] = await Promise.all([
        ConcertBanner.countDocuments({ $or: [{ placement: 'tickets' }, { placement: { $exists: false } }] }),
        Ticket.countDocuments(),
      ]);
      if (bannerCount === 0 && ticketCount === 0) {
        await seedData({ onlyConcert: true });
      }
    }
    if (!setting?.seedMeta?.homeBannersSeeded) {
      const homeCount = await ConcertBanner.countDocuments({ placement: 'home' });
      if (homeCount === 0) {
        await seedData({ onlyHomeBanners: true });
      } else {
        await Setting.findOneAndUpdate(
          { key: 'global' },
          { $set: { 'seedMeta.homeBannersSeeded': true } },
          { upsert: true }
        );
      }
    }
  }
};

const run = async () => {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('MONGODB_URI non définie dans .env');
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 30000 });
  console.log(`[Seed] Connecté : ${mongoose.connection.host}`);

  await seedData({ onlyConcert: false });

  const summary = await Promise.all([
    User.countDocuments(),
    Category.countDocuments(),
    Service.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    ContactMessage.countDocuments(),
    ConcertBanner.countDocuments(),
    Ticket.countDocuments(),
  ]);
  console.log(
    `[Seed] Base — utilisateurs: ${summary[0]}, catégories: ${summary[1]}, services: ${summary[2]}, ` +
      `produits: ${summary[3]}, commandes: ${summary[4]}, messages: ${summary[5]}, ` +
      `bannières: ${summary[6]}, billets: ${summary[7]}`
  );

  await mongoose.disconnect();
  console.log('[Seed] Terminé avec succès.');
};

/* -------------------------------------------------------------------------- */
/*  Point d'entrée                                                             */
/*  Le script ne s'exécute que s'il est lancé directement (npm run seed), ce    */
/*  qui permet de l'importer dans des tests sans toucher à la base.            */
/* -------------------------------------------------------------------------- */

const isMain =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  run().catch((err) => {
    console.error('[Seed] Erreur :', err);
    process.exit(1);
  });
}

export {
  run,
  seedData,
  ensureSeedAssets,
  ensureDatabaseBootstrapped,
  ADMIN,
  USERS,
  CATEGORIES,
  SERVICES,
  PRODUCTS,
  ORDERS,
  CONTACT_MESSAGES,
  CONCERT_BANNERS,
  TICKETS,
};

