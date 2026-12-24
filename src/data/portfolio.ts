export interface PortfolioProject {
  id: string;
  index: string;
  name: string;
  slug: string;
  summary: string;
  categories: string[];
  primaryCategory: string;
  stack: string[];
  desktopImage: string;
  detailImage: string;
  mobileImage: string;
  alt: string;
  detailAlt: string;
  url: string;
}

export const SITE = {
  name: "Diganta Pal",
  firstName: "Diganta",
  lastName: "Pal",
  role: "Creative developer & designer",
  studioLine: "Founder of HONEST. · India",
  email: "dp2005317@gmail.com",
  canonicalUrl: "https://www.digantapal.me/",
  cvUrl: "/Diganta_Pal.pdf",
  portrait: {
    original: "/20251026_130156.jpg",
    masterPng: "/portrait/diganta-cutout.png",
    webp: "/portrait/diganta-cutout.webp",
    width: 1200,
    height: 949,
    alt: "Black-and-white cutout portrait of Diganta Pal wearing thin-rimmed glasses and a polo shirt.",
    // Optical coordinates inside diganta-cutout (0..1 from top-left)
    opticalEyeX: 0.415,
    opticalEyeY: 0.391,
    hairTopY: 0.015,
    chinY: 0.62,
  },
  socials: [
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/diganta-pal",
    },
    {
      label: "GitHub",
      href: "https://github.com/dp2005317",
    },
  ],
  timeline: [
    { year: "2022", label: "Freelancing", detail: "Started building real-world client websites and digital interfaces." },
    { year: "2024", label: "Joined UIT Burdwan", detail: "Pursuing B.E. in Information Technology (2024–2028)." },
    { year: "2025", label: "Founded HONEST.", detail: "Launched a creative digital studio for web, branding, design, and AI work." },
  ],
  education: [
    {
      degree: "Bachelor of Engineering in Information Technology",
      school: "UIT, Burdwan University",
      period: "2024 – 2028",
    },
    {
      degree: "High School (10th & 12th)",
      school: "The Gurukul, Jalandhar",
      period: "",
    },
  ],
  languages: {
    native: ["Hindi", "Punjabi"],
    professional: ["English", "Bengali"],
  },
  experience: [
    {
      role: "Founder & Creative Director",
      org: "HONEST.",
      summary:
        "Spearheading brand development, web platform architecture, and production-ready responsive interfaces.",
    },
    {
      role: "Frontend Developer (Freelance)",
      org: "R.J. Enterprises",
      summary:
        "Engineered custom responsive web interfaces in HTML5, CSS3, and JavaScript directly with business stakeholders.",
    },
  ],
  additionalProjects: [
    {
      name: "CamBridge",
      summary:
        "Utility tool broadcasting mobile video feeds directly to web browsers over local network connections without plugins.",
    },
  ],
  toolsByPurpose: [
    {
      group: "Web Development",
      items: ["HTML5", "CSS3", "JavaScript", "TypeScript", "React.js", "Next.js", "Node.js", "Tailwind CSS", "GSAP", "Three.js", "UI/UX"],
    },
    {
      group: "AI & Engineering",
      items: ["Generative AI", "LLM Integration", "Prompt Engineering", "AI-Powered Applications", "Python"],
    },
    {
      group: "Creative & Design",
      items: ["Figma", "Canva", "Wireframing", "Brand Identity", "UI Prototyping", "Graphic Design"],
    },
    {
      group: "Video Production",
      items: ["DaVinci Resolve", "Motion Graphics", "Audio Synchronization", "Storyboarding"],
    },
  ],
} as const;

export const PROJECTS: readonly PortfolioProject[] = [
  {
    id: "honest",
    index: "01",
    name: "HONEST.",
    slug: "honest",
    summary: "Creative studio website built with clean service framing, direct pricing, and focused typography.",
    categories: ["Studio"],
    primaryCategory: "Studio",
    stack: ["Next.js", "Tailwind CSS"],
    desktopImage: "/projects/web/honest-desktop.webp",
    detailImage: "/projects/web/honest-detail.webp",
    mobileImage: "/projects/web/honest-mobile.webp",
    alt: "HONEST. creative studio homepage featuring the headline 'Professional Editing. Honest Pricing.' and a blue studio desk card.",
    detailAlt: "HONEST. pricing cards section for Video Editing, Graphic Designing, and Website Development.",
    url: "https://honestvisions.app/",
  },
  {
    id: "rj-enterprise",
    index: "02",
    name: "R.J ENTERPRISE",
    slug: "rj-enterprise",
    summary: "Website for a security solutions business presenting services and corporate enquiries clearly.",
    categories: ["Business"],
    primaryCategory: "Business",
    stack: ["React", "TypeScript"],
    desktopImage: "/projects/web/rj-desktop.webp",
    detailImage: "/projects/web/rj-detail.webp",
    mobileImage: "/projects/web/rj-mobile.webp",
    alt: "R.J ENTERPRISE homepage for corporate security solutions.",
    detailAlt: "R.J ENTERPRISE services and security capabilities section.",
    url: "https://rjenterprise.org.in/",
  },
  {
    id: "cafebucks",
    index: "03",
    name: "CAFEBUCKS",
    slug: "cafebucks",
    summary: "Online shop and brand experience for a specialty coffee roastery with smooth motion.",
    categories: ["E-commerce"],
    primaryCategory: "E-commerce",
    stack: ["Framer Motion"],
    desktopImage: "/projects/web/cafebucks-desktop.webp",
    detailImage: "/projects/web/cafebucks-detail.webp",
    mobileImage: "/projects/web/cafebucks-mobile.webp",
    alt: "CAFEBUCKS coffee roastery homepage with moody interior photography and gold serif headline 'Where Coffee Meets Culture'.",
    detailAlt: "CAFEBUCKS heritage section 'Rooted in Tradition.' with warm cream background and arched café photograph.",
    url: "https://cafebucks-three.vercel.app/",
  },
  {
    id: "rv-salon",
    index: "04",
    name: "RV SALON",
    slug: "rv-salon",
    summary: "Salon and spa website pairing luxury photography, service discovery, and direct booking.",
    categories: ["Beauty"],
    primaryCategory: "Beauty",
    stack: ["React", "Tailwind CSS"],
    desktopImage: "/projects/web/rvsalon-desktop.webp",
    detailImage: "/projects/web/rvsalon-detail.webp",
    mobileImage: "/projects/web/rvsalon-mobile.webp",
    alt: "RV SALON homepage featuring the serif headline 'Luxury Beauty Beyond Expectations' and appointment booking action.",
    detailAlt: "RV SALON services and portfolio gallery section titled 'The Masterpieces'.",
    url: "https://rvbeauty.netlify.app/",
  },
  {
    id: "drawarc",
    index: "05",
    name: "DRAWARC",
    slug: "drawarc",
    summary: "AI-powered system design platform transforming natural-language prompts into structured architecture diagrams, data flows, and APIs.",
    categories: ["Tools"],
    primaryCategory: "Tools",
    stack: ["Next.js", "Framer"],
    desktopImage: "/projects/web/drawarc-desktop.webp",
    detailImage: "/projects/web/drawarc-detail.webp",
    mobileImage: "/projects/web/drawarc-mobile.webp",
    alt: "DRAWARC dark-mode interactive whiteboard for drawing system architecture with prompt bar and canvas properties.",
    detailAlt: "DRAWARC architecture diagram workspace detail view.",
    url: "https://drawarc.vercel.app/",
  },
  {
    id: "unseen-miles",
    index: "06",
    name: "UNSEEN MILES",
    slug: "unseen-miles",
    summary: "End-to-end AI travel concierge combining Gemini tool-calling, Tavily live search fallback, Google Maps routes, Open-Meteo weather, and currency conversion.",
    categories: ["AI"],
    primaryCategory: "AI",
    stack: ["Next.js", "Gemini AI", "Google Maps"],
    desktopImage: "/projects/web/unseenmiles-desktop.webp",
    detailImage: "/projects/web/unseenmiles-detail.webp",
    mobileImage: "/projects/web/unseenmiles-mobile.webp",
    alt: "Unseen Miles AI travel concierge homepage over Himalayan peaks with headline 'Travel Beyond the Ordinary.' and trip planner bar.",
    detailAlt: "Unseen Miles destination cards and intelligent travel engine overview.",
    url: "https://unseen-miles.vercel.app/",
  },
  {
    id: "warden-aa-raha-hai",
    index: "07",
    name: "WARDEN AA RAHA HAI!",
    slug: "warden-aa-raha-hai",
    summary: "Interactive hostel stealth-horror web game featuring multiplayer rooms, atmospheric audio, and live practice mode.",
    categories: ["Game"],
    primaryCategory: "Game",
    stack: ["JavaScript", "Web Audio", "Multiplayer"],
    desktopImage: "/projects/web/warden-desktop.webp",
    detailImage: "/projects/web/warden-detail.webp",
    mobileImage: "/projects/web/warden-mobile.webp",
    alt: "WARDEN AA RAHA HAI! Block C game title screen with Create Room, Join Room, and Practice menu beside a flashlight-lit doorway.",
    detailAlt: "Close-up crop of the Warden peeking past hostel room 207 door with a glowing flashlight.",
    url: "https://warden-aa-raha-hai.onrender.com/",
  },
  {
    id: "careermap-ai",
    index: "08",
    name: "CAREERMAP AI",
    slug: "careermap-ai",
    summary: "Interactive career and spatial skill-discovery platform helping students explore roles, salary intelligence, and skill progressions.",
    categories: ["AI"],
    primaryCategory: "AI",
    stack: ["Next.js", "TypeScript", "AI"],
    desktopImage: "/projects/web/careermap-desktop.webp",
    detailImage: "/projects/web/careermap-detail.webp",
    mobileImage: "/projects/web/careermap-mobile.webp",
    alt: "CareerMap AI homepage featuring headline 'Where Careers Grow' above an interactive spatial map of Indian tech hubs.",
    detailAlt: "CareerMap AI use cases section for college students, software engineers, and campuses.",
    url: "https://careermap-ai.vercel.app/",
  },
] as const;

export interface ProjectFilter {
  label: string;
  count: number;
}

export function getProjectFilters(): ProjectFilter[] {
  const counts = new Map<string, number>();
  for (const project of PROJECTS) {
    for (const cat of project.categories) {
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
  }
  const ordered = ["Studio", "Business", "E-commerce", "Beauty", "Tools", "AI", "Game"];
  const result: ProjectFilter[] = [{ label: "All", count: PROJECTS.length }];
  for (const cat of ordered) {
    const count = counts.get(cat);
    if (count && count > 0) {
      result.push({ label: cat, count });
    }
  }
  for (const [cat, count] of counts.entries()) {
    if (!ordered.includes(cat) && count > 0) {
      result.push({ label: cat, count });
    }
  }
  return result;
}
