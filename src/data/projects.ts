import type { Collection, CollectionId, Project } from "@/lib/types";

import roadbuddyPoster from "../../public/images/projects/roadbuddy-poster.jpg";
import roadbuddyApp from "../../public/images/projects/roadbuddy-app.jpg";
import roadbuddyLogo from "../../public/images/projects/roadbuddy-logo.png";
import partnerApp from "../../public/images/projects/roadbuddy-partner-app.jpg";
import partnerLogo from "../../public/images/projects/roadbuddy-partner-logo.png";
import kaashtaCard from "../../public/images/projects/kaashta-card.jpg";
import kaashtaBanner from "../../public/images/projects/kaashta-banner.jpg";
import kaashtaWorkshop from "../../public/images/projects/kaashta-workshop.jpg";
import easygoIcon from "../../public/images/projects/easygo-icon.jpg";

/*
 * Project catalogue.
 * Facts come from the resume and from each project's own source code.
 * Only links that were verified (resume, local git remotes, deployed URL) are listed.
 * To add a project: append an object below and pick the collections it belongs to.
 */

const roadbuddyPosterImage = {
  src: roadbuddyPoster,
  alt: "Launch poster announcing RoadBuddy and RoadBuddy Partner on Google Play",
  caption: "Official launch poster — RoadBuddy and RoadBuddy Partner, now live on Google Play.",
};

export const projects: Project[] = [
  {
    slug: "va-groups-ecommerce",
    title: "VA Groups – Electronics E-Commerce",
    tagline: "Connected Web & Mobile Commerce",
    category: "Flutter Application",
    platform: "Mobile",
    status: "In development",
    summary:
      "A Flutter-based electronics e-commerce application connected to an existing web platform, delivering synchronized product data and a seamless mobile shopping experience.",
    overview:
      "Developed a comprehensive Flutter mobile application for an existing electronics e-commerce platform. The application brings the web platform's shopping experience to mobile devices through integrated backend services, allowing product information and supported content updates made on the web platform to reflect in the mobile application. The project focuses on cross-platform development, dynamic data integration, responsive interfaces, and maintaining a consistent shopping experience across web and mobile platforms.",
    problem:
      "Transforming an existing electronics e-commerce web platform into a comprehensive mobile application while maintaining consistent functionality, data accuracy, and a mobile-friendly shopping experience.",
    solution:
      "Developed a Flutter-based mobile interface integrated with the existing platform's backend services, allowing supported product and content changes to reflect across the web and mobile experiences without maintaining separate static product data.",
    features: [
      "Electronics product catalogue",
      "Dynamic category navigation",
      "Product search and filtering",
      "Product details",
      "Shopping cart and wishlist",
      "Order management",
      "User authentication",
      "Account and profile management",
      "Notifications",
      "Web and mobile data synchronization",
      "Centralized product and content updates",
      "Responsive Flutter UI",
      "Backend API integration",
    ],
    development: [
      "Flutter cross-platform mobile development",
      "Dart programming",
      "Integration with an existing e-commerce web platform",
      "Dynamic backend-connected application data",
      "Web-to-mobile content synchronization",
      "Reusable mobile UI components",
      "Scalable application architecture",
      "Loading and error-state management",
    ],
    stack: ["Flutter", "Dart", "REST APIs", "Backend Integration", "Web-to-Mobile Integration"],
    links: [{ label: "View Website", href: "https://circuitpoint.circuitpointcare.com/home", kind: "live" }],
    collections: ["featured", "flutter"],
    theme: { accent: "#e50914", from: "#2c060c", to: "#0b0b0f" },
    art: { kind: "emblem", icon: "briefcase" },
    gallery: [],
  },
  {
    slug: "roadbuddy",
    title: "RoadBuddy",
    tagline: "On-demand roadside assistance, one tap away.",
    category: "Flutter Application",
    platform: "Android",
    status: "Live on Google Play",
    summary:
      "Connects vehicle owners with nearby mechanics, towing services and professional drivers for on-demand roadside assistance.",
    overview:
      "RoadBuddy is a production Flutter application for vehicle owners. It connects them with nearby mechanics, towing services and professional drivers, and carries a request all the way from discovery and booking to verified completion.",
    problem:
      "When a vehicle breaks down, owners need help fast — but finding a trustworthy mechanic, tow truck or driver nearby, and knowing when they will arrive, is slow and uncertain.",
    solution:
      "RoadBuddy shows live service providers around the user on a map, lets them book through location-based workflows, and keeps them informed with real-time notifications and live job status until the job is verified with an OTP.",
    features: [
      "Google Maps with GPS location services",
      "Places Autocomplete for pickup and service locations",
      "Live discovery of nearby service providers",
      "Location-based booking workflows",
      "Secure OTP-based job verification",
      "Full booking lifecycle management",
      "Emergency SOS",
      "Real-time push notifications",
      "Live job status tracking",
      "Driver booking for One-Way, Round-Trip and Outstation trips",
      "API-driven fare estimation",
    ],
    stack: ["Flutter", "Dart", "Riverpod", "Google Maps", "Dio", "Firebase"],
    development: [
      "Built with Flutter and Dart, with Riverpod managing application state.",
      "Dio-based networking for booking, fare-estimation and job-status APIs.",
      "Google Maps, GPS and Places Autocomplete power every location-aware flow.",
      "Firebase delivers real-time push notifications for booking updates.",
      "Released on Google Play together with the RoadBuddy Partner app.",
    ],
    links: [],
    gallery: [
      roadbuddyPosterImage,
      {
        src: roadbuddyApp,
        alt: "RoadBuddy home screen with Request Assistance button and service shortcuts",
        caption: "RoadBuddy home screen, as featured in the launch poster.",
      },
    ],
    collections: ["featured", "flutter", "published"],
    theme: { accent: "#FF3B3B", from: "#3A0B10", to: "#0B0B0D" },
    art: { kind: "device", image: roadbuddyApp, alt: "RoadBuddy app home screen", logo: roadbuddyLogo },
  },
  {
    slug: "roadbuddy-partner",
    title: "RoadBuddy Partner",
    tagline: "The service-partner side of RoadBuddy.",
    category: "Flutter Application",
    platform: "Android",
    status: "Live on Google Play",
    summary:
      "The partner app for mechanics, workshop owners and drivers to receive, manage and complete RoadBuddy service requests.",
    overview:
      "RoadBuddy Partner is the partner-side Flutter application of the RoadBuddy platform. Mechanics, workshop owners and professional drivers use it to receive customer requests, navigate to the customer, complete the job and get paid.",
    problem:
      "Service partners need a dependable way to receive nearby jobs instantly, prove that work started and finished, and keep track of what they have earned.",
    solution:
      "The app pairs real-time job requests and live GPS synchronisation with a two-step OTP check at job start and completion, followed by billing, multiple payment options and an earnings history.",
    features: [
      "Real-time job requests",
      "Online / Offline availability toggle",
      "Live GPS location synchronisation",
      "Navigation to the customer",
      "Job acceptance workflows",
      "Two-step OTP verification for job start and completion",
      "Billing and payment workflows for completed services",
      "Cash, QR-based and Razorpay payments",
      "Instant booking alerts with Firebase Cloud Messaging",
      "Earnings, wallet, completed-job and cancellation history",
    ],
    stack: ["Flutter", "Dart", "Riverpod", "GoRouter", "Dio", "Firebase"],
    development: [
      "Flutter and Dart, with Riverpod for state and GoRouter for navigation.",
      "Dio networking for job, billing and payment APIs.",
      "Firebase Cloud Messaging for instant booking alerts.",
      "Razorpay, QR and cash payment flows after OTP-verified job completion.",
      "Released on Google Play together with the RoadBuddy customer app.",
    ],
    links: [],
    gallery: [
      roadbuddyPosterImage,
      {
        src: partnerApp,
        alt: "RoadBuddy Partner dashboard showing earnings, job counts and recent jobs",
        caption: "Partner dashboard, as featured in the launch poster.",
      },
    ],
    collections: ["featured", "flutter", "published"],
    theme: { accent: "#FF6B4A", from: "#3A120B", to: "#0B0B0D" },
    art: { kind: "device", image: partnerApp, alt: "RoadBuddy Partner app dashboard", logo: partnerLogo },
  },
  {
    slug: "sva-business-user",
    title: "SVA Business User",
    tagline: "Business operations, managed from your phone.",
    category: "Flutter Application",
    platform: "Android",
    status: "Live on Google Play",
    summary:
      "A production Flutter app for business users to manage jobs, employees and day-to-day operational workflows.",
    overview:
      "SVA Business User is a production Flutter application built for business users. It brings jobs, employees and business operations into one authenticated mobile experience, and I handled it through to release on Google Play.",
    problem:
      "Business users need to manage jobs and employees on the move, with their data protected behind secure authentication.",
    solution:
      "An API-driven Flutter app with JWT-based authorisation and session management, where every screen is backed by authenticated data flows with clear loading and error states.",
    features: [
      "Job management",
      "Employee management",
      "Business operational workflows",
      "Secure sign-in with JWT-based authorisation",
      "Session management and protected workflows",
      "Dynamic, API-driven screens with loading and error states",
    ],
    stack: ["Flutter", "Dart", "REST API", "JWT", "Firebase"],
    development: [
      "REST API integration with authenticated data flows and JSON parsing.",
      "Structured error handling and loading states across the app.",
      "JWT-based authorisation and session management.",
      "Production release and Play Store deployment handled end to end.",
    ],
    links: [],
    gallery: [],
    collections: ["featured", "flutter", "published"],
    theme: { accent: "#E0325F", from: "#2B0716", to: "#0B0B0D" },
    art: { kind: "emblem", icon: "briefcase" },
  },
  {
    slug: "kaashta-crafts",
    title: "Kaashta Crafts",
    tagline: "Handcrafted wooden products, beautifully sold online.",
    category: "Full-Stack Web Application",
    platform: "Web",
    status: "Live on the web",
    summary:
      "A full-stack e-commerce platform for handcrafted wooden products — from discovery and cart to orders and PDF invoices.",
    overview:
      "Kaashta Crafts is a full-stack e-commerce platform for handcrafted wooden products. Customers browse categories, save favourites, check out and track their orders; the business manages its catalogue, promotions and orders from an admin dashboard.",
    problem:
      "A handcrafted wooden products brand needed its own online store — one that showcases the craft and also handles accounts, orders and promotions without manual work.",
    solution:
      "A responsive Next.js storefront backed by MongoDB, with Google sign-in, an admin dashboard, Cloudinary-hosted product images, promo codes, automated order-confirmation emails and downloadable PDF invoices.",
    features: [
      "Product discovery and categories",
      "Shopping cart and wishlist",
      "Google OAuth sign-in",
      "Checkout and order management",
      "Order history with downloadable PDF invoices",
      "Promo codes",
      "Automated order-confirmation emails",
      "Admin dashboard",
      "Cloudinary image management",
    ],
    stack: ["Next.js", "React", "TypeScript", "Node.js", "MongoDB", "Tailwind CSS", "NextAuth", "Cloudinary"],
    development: [
      "Next.js App Router with API route handlers for products, categories, orders, cart, wishlist and promo codes.",
      "MongoDB data models for products, categories, orders, users, promo codes and enquiries.",
      "NextAuth for Google OAuth authentication.",
      "Cloudinary for product image uploads and delivery.",
      "Nodemailer order-confirmation emails and jsPDF invoice generation.",
      "Deployed to production on Vercel.",
    ],
    links: [
      { kind: "live", label: "Visit live site", href: "https://kaashtacrafts.vercel.app" },
      { kind: "github", label: "View source", href: "https://github.com/Sabari1718/kaashtacrafts" },
    ],
    gallery: [
      {
        src: kaashtaBanner,
        alt: "Kaashta Crafts storefront banner with a craftsman carving wood and product categories",
        caption: "Storefront hero banner from the Kaashta Crafts site.",
      },
      {
        src: kaashtaWorkshop,
        alt: "Woodworking workshop with a craftsman planing timber at a workbench",
        caption: "Workshop imagery from the Kaashta Crafts brand assets.",
      },
    ],
    collections: ["featured", "fullstack", "published"],
    theme: { accent: "#D08A4A", from: "#2E1A0E", to: "#0B0B0D" },
    art: { kind: "cover", image: kaashtaCard, alt: "Craftsman carving a wooden product in a workshop" },
    heroImage: { src: kaashtaWorkshop, alt: "Woodworking workshop" },
  },
  {
    slug: "buy-land-india",
    title: "Buy Land India",
    tagline: "A land and property platform.",
    category: "Web Project",
    platform: "Web",
    status: "Portfolio project",
    summary: "A land and property platform. The full case study is available on request.",
    overview:
      "Buy Land India is part of my project portfolio. Its detailed write-up — the problem, features and technology — is not published here yet. I am happy to walk you through it personally.",
    stack: [],
    links: [],
    gallery: [],
    collections: ["fullstack"],
    theme: { accent: "#E0B04A", from: "#2A1608", to: "#0B0B0D" },
    art: { kind: "emblem", icon: "land" },
  },
  {
    slug: "easygo",
    title: "EasyGo",
    tagline: "Know exactly where your bus is.",
    category: "Flutter Application",
    platform: "Mobile",
    status: "In development",
    summary:
      "A real-time bus tracking app for passengers and drivers — find nearby buses, plan trips and follow a bus live on the map.",
    overview:
      "EasyGo is a Flutter mobility app with two sides: passengers find nearby buses, search routes and follow a bus live on the map, while drivers manage their current trip and share their location in real time.",
    problem:
      "Passengers waiting at a stop rarely know where their bus is, how far away it is, or when it will arrive.",
    solution:
      "EasyGo streams live bus locations over Socket.IO to a Google Maps view, with ETAs, stop timelines and route progress — and gives drivers a focused app to run their trip.",
    features: [
      "OTP-based login",
      "Separate passenger and driver experiences",
      "Live bus tracking on Google Maps",
      "Real-time location updates over Socket.IO",
      "Source-to-destination search, e.g. “Pollachi to Coimbatore”",
      "Trip planner",
      "Nearby buses with ETA",
      "Route details and timeline-style stop views",
      "In-app notifications and saved items",
      "Driver dashboard, current trip and live location sharing",
    ],
    stack: ["Flutter", "Dart", "Riverpod", "GoRouter", "Dio", "Google Maps", "Geolocator", "Socket.IO"],
    development: [
      "Feature-first architecture with data, domain and presentation layers per feature.",
      "Riverpod for state management and GoRouter for navigation.",
      "Dio networking plus a Socket.IO client for live bus positions.",
      "Geolocator and geocoding for location; flutter_secure_storage for session tokens.",
      "A reusable design system — buttons, cards, live badges, status chips and map controls.",
    ],
    links: [{ kind: "github", label: "View source", href: "https://github.com/Sabari1718/Easy-GO" }],
    gallery: [
      {
        src: easygoIcon,
        alt: "EasyGo app icon showing a bus on a road with a location pin",
        caption: "EasyGo app icon.",
      },
    ],
    collections: ["featured", "flutter"],
    theme: { accent: "#FF4D6D", from: "#2A0A1A", to: "#0B0B0D" },
    art: { kind: "emblem", logo: easygoIcon },
  },
];

export const collections: Collection[] = [
  { id: "featured", title: "Featured Projects", description: "Explore the applications and digital products I've built." },
  { id: "flutter", title: "Flutter Applications", description: "Cross-platform mobile apps built with Flutter and Dart." },
  { id: "fullstack", title: "Full-Stack Projects", description: "End-to-end web platforms, from database to UI." },
  { id: "published", title: "Published Applications", description: "Shipped and live — on Google Play and the web." },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getCollectionProjects(id: CollectionId): Project[] {
  return projects.filter((p) => p.collections.includes(id));
}
