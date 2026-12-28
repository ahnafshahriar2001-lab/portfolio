/**
 * PORTFOLIO CONTENT CONFIGURATION
 * -------------------------------
 * Edit this file to update text, contact details, or add/edit/reorder/delete projects.
 * After adding or removing videos, run:
 *     node scripts/process-media.mjs
 *
 * Original video and photo files are NEVER modified or deleted.
 */

window.PORTFOLIO_CONTENT = {
  meta: {
    siteTitle: "Ahnaf Shahriar — Video Editor · LuMexa Studio",
    description:
      "Portfolio of Ahnaf Shahriar (LuMexa Studio), a video editor in Dhaka, Bangladesh specializing in dark, cinematic storytelling, reels, talking-head edits, motion graphics, and 3D animation.",
    fps: 30,
  },

  profile: {
    name: "Ahnaf Shahriar",
    firstName: "Ahnaf",
    lastName: "Shahriar",
    title: "Video Editor · LuMexa Studio",
    location: "Dhaka, Bangladesh",
    availability: "Available for freelance & studio projects",
    heroTagline: "Dark, cinematic storytelling from raw footage to final cut.",
    bio: "I'm Ahnaf, a video editor with a taste for dark, cinematic storytelling. I turn raw footage into clear, engaging videos, and use AI-assisted tools like ElevenLabs and Canva to take ideas from script to final cut. Have a project in mind? Let's talk.",
    studio: {
      name: "LuMexa Studio",
      tagline: "Ideas into motion",
      discipline: "Video Editing & Motion",
      logo: "assets/lumexa-logo.png",
      note: "LuMexa Studio is my video editing & motion page — where I share my latest reels, timeline breakdowns, and visual work. Visitors and clients can reach out to me directly through the page.",
      url: "https://www.facebook.com/share/1FuUXi3E6T/?mibextid=wwXIfr",
    },
    photo: {
      sourceFile: "New photo.jpeg",
      path: "assets/photo.png",
      alt: "Black and white portrait of Ahnaf Shahriar, Video Editor",
      // Original background kept intact; pure B&W with baked 4-edge cubic mist feather PNG
      mistBlendPng: true,
    },
  },

  contact: {
    email: "ahnafshahriar2001@gmail.com",
    whatsappDisplay: "+880 1992-311701",
    whatsappNumber: "8801992311701",
    whatsappPrefill: "Hi Ahnaf, I saw your portfolio and would like to discuss a video project.",
    studioPage: {
      label: "LuMexa Studio",
      tagline: "Ideas into motion · My official page",
      description: "Contact me directly through my LuMexa Studio Facebook page.",
      buttonLabel: "Contact via LuMexa Studio ↗",
      url: "https://www.facebook.com/share/1FuUXi3E6T/?mibextid=wwXIfr",
      logo: "assets/lumexa-logo.png",
    },
    ctaHeadline: "Have a project in mind?",
    ctaSubtext:
      "Send a message right here, or reach out directly via WhatsApp or my LuMexa Studio page — let's shape your footage into a sharp final cut.",
    form: {
      endpoint: "https://formsubmit.co/ajax/ahnafshahriar2001@gmail.com",
      subject: "New Portfolio Inquiry — Ahnaf Shahriar",
      eyebrow: "DIRECT MESSAGE",
      badge: "START A PROJECT",
      nameLabel: "Name",
      namePlaceholder: "Your full name",
      emailLabel: "Email address",
      emailPlaceholder: "you@example.com",
      messageLabel: "Message",
      messagePlaceholder: "Tell me about your video, style, timeline, or idea...",
      submitLabel: "Send Message",
      sendingLabel: "Sending...",
      successMessage:
        "Thank you! Your message has been sent to Ahnaf. I'll review your project details and reply soon.",
      errorMessage:
        "Unable to send right now. Please try again, or open your message directly in your email app below.",
    },
    socials: [],
  },

  services: [
    {
      name: "Reels Edit",
      detail: "High-retention vertical cuts with rhythmic pacing, kinetic captions, and sound design.",
    },
    {
      name: "Talking Head Video",
      detail: "Clean studio polish, b-roll layering, callout graphics, and sharp narrative flow.",
    },
    {
      name: "SaaS Animation Explainer",
      detail: "Clear UI motion and visual storytelling that make software products effortless to grasp.",
    },
    {
      name: "Motion Graphics",
      detail: "Custom typography, lower thirds, timeline visualizers, and kinetic design systems.",
    },
    {
      name: "3D Animation (After Effects)",
      detail: "3D camera depth, parallax layering, lighting, and composited transitions.",
    },
    {
      name: "Documentary",
      detail: "Atmospheric pacing, archival layering, and cohesive narrative arc.",
    },
    {
      name: "Advertising Video",
      detail: "Hook-first commercial visuals built to hold attention and elevate products.",
    },
  ],

  skills: [
    { name: "Adobe Premiere Pro", group: "Editing" },
    { name: "Adobe After Effects", group: "Motion & 3D" },
    { name: "CapCut", group: "Short-Form" },
    { name: "Higgsfield with Claude", group: "AI Video" },
    { name: "Antigravity", group: "AI Workflow" },
    { name: "ElevenLabs", group: "AI Voice & Audio" },
    { name: "Suno AI", group: "AI Music" },
    { name: "Canva", group: "Design" },
  ],

  categories: [
    "All",
    "Reels & Talking Head",
    "Motion & 3D",
    "Advertising",
    "Documentary & Film",
  ],

  /**
   * PROJECTS LIST (Descending numerical order: Portfolio 10 -> Portfolio 2)
   * Reorder, rename, edit, add, or remove entries here.
   * `sourceFile` is relative to the Portfolio root folder (originals stay untouched).
   */
  projects: [
    {
      id: "spotify-saas-explainer",
      portfolioNumber: 10,
      title: "Spotify — SaaS Product Animation Explainer",
      category: "Motion & 3D",
      aspect: "16:9",
      aspectRatio: "16 / 9",
      durationLabel: "00:38",
      resolutionLabel: "1080p",
      summary:
        "38-second 16:9 SaaS product explainer for Spotify animated in After Effects, featuring 3D UI cards, kinetic typography, interactive playlist and Premium toggle demos, smooth feathered transitions, and synced voiceover & sound design.",
      tools: ["Adobe After Effects", "ElevenLabs"],
      sourceFile: "Portfolio 10.mp4",
      thumbTime: 22.5,
      previewStart: 1.5,
      video: "assets/videos/spotify-saas-explainer.mp4",
      preview: "assets/previews/spotify-saas-explainer-preview.mp4",
      thumb: "assets/thumbs/spotify-saas-explainer.jpg",
    },
    {
      id: "winter-nutrition-reel",
      portfolioNumber: 9,
      title: "Winter Nutrition — Raw vs. Final Talking Head",
      category: "Reels & Talking Head",
      aspect: "9:16",
      aspectRatio: "9 / 16",
      durationLabel: "00:36",
      resolutionLabel: "1080p",
      summary:
        "Side-by-side raw-to-final vertical Bangla wellness talking head edit featuring custom neon-lime motion graphics, animated step trackers, dark UI nutrition checklists, and colour grading.",
      tools: ["Adobe Premiere Pro", "Adobe After Effects", "CapCut"],
      sourceFile: "Portfolio 9 .mp4",
      thumbTime: 1.8,
      previewStart: 8.5,
      video: "assets/videos/winter-nutrition-reel.mp4",
      preview: "assets/previews/winter-nutrition-reel-preview.mp4",
      thumb: "assets/thumbs/winter-nutrition-reel.jpg",
    },
    {
      id: "apple-design-documentary",
      portfolioNumber: 8,
      title: "Apple Design Principles — Documentary & Motion Edit",
      category: "Documentary & Film",
      aspect: "16:9",
      aspectRatio: "16 / 9",
      durationLabel: "01:20",
      resolutionLabel: "1080p",
      summary:
        "Textured editorial documentary and motion graphics piece exploring Macintosh history and Apple's design principles through paper-cut animation, archival typography, and dynamic visual storytelling.",
      tools: ["Adobe After Effects", "Adobe Premiere Pro", "ElevenLabs"],
      sourceFile: "Portfolio 8.mp4",
      thumbTime: 40.0,
      previewStart: 36.0,
      video: "assets/videos/apple-design-documentary.mp4",
      preview: "assets/previews/apple-design-documentary-preview.mp4",
      thumb: "assets/thumbs/apple-design-documentary.jpg",
    },
    {
      id: "bangla-creator-edit",
      portfolioNumber: 7,
      title: "Bangla Creator — Raw vs. Final Talking Head",
      category: "Reels & Talking Head",
      aspect: "9:16",
      aspectRatio: "9 / 16",
      durationLabel: "00:53",
      resolutionLabel: "1080p",
      summary:
        "Podcast-style dark studio talking head edit comparing raw camera feed against the final cut with custom Bangla motion graphics cards and sound polish.",
      tools: ["Adobe Premiere Pro", "Adobe After Effects", "CapCut"],
      sourceFile: "Portfolio 7.mp4",
      thumbTime: 42.0,
      previewStart: 38.0,
      video: "assets/videos/bangla-creator-edit.mp4",
      preview: "assets/previews/bangla-creator-edit-preview.mp4",
      thumb: "assets/thumbs/bangla-creator-edit.jpg",
    },
    {
      id: "execution-talking-head",
      portfolioNumber: 6,
      title: "Execution — Cinematic Talking Head Edit",
      category: "Reels & Talking Head",
      aspect: "9:16",
      aspectRatio: "9 / 16",
      durationLabel: "00:40",
      resolutionLabel: "1080p",
      summary:
        "Raw-to-final dark-studio talking head transformation featuring editorial serif/sans kinetic typography, warm glow accents, and tight vocal pacing.",
      tools: ["Adobe Premiere Pro", "Adobe After Effects"],
      sourceFile: "Portfolio 6.mp4",
      thumbTime: 31.5,
      previewStart: 28.0,
      video: "assets/videos/execution-talking-head.mp4",
      preview: "assets/previews/execution-talking-head-preview.mp4",
      thumb: "assets/thumbs/execution-talking-head.jpg",
    },
    {
      id: "lifstio-promo-reel",
      portfolioNumber: 5,
      title: "Lifstio Promo — Before & After Reel Edit",
      category: "Reels & Talking Head",
      aspect: "9:16",
      aspectRatio: "9 / 16",
      durationLabel: "00:53",
      resolutionLabel: "1080p",
      summary:
        "Side-by-side raw-to-final vertical promo reel with Bangla kinetic captions, product callouts, colour grading, and energetic social-first rhythm.",
      tools: ["Adobe Premiere Pro", "Adobe After Effects", "CapCut"],
      sourceFile: "Portfolio 5.mp4",
      thumbTime: 25.0,
      previewStart: 20.0,
      video: "assets/videos/lifstio-promo-reel.mp4",
      preview: "assets/previews/lifstio-promo-reel-preview.mp4",
      thumb: "assets/thumbs/lifstio-promo-reel.jpg",
    },
    {
      id: "crimson-cane-commercial",
      portfolioNumber: 4,
      title: "Crimson Cane — Luxury Product Commercial",
      category: "Advertising",
      aspect: "9:16",
      aspectRatio: "9 / 16",
      durationLabel: "00:15",
      resolutionLabel: "1080p",
      summary:
        "High-contrast 15-second luxury beverage commercial showcasing reference-driven AI video generation, moody lighting consistency, and commercial pacing.",
      tools: ["Higgsfield with Claude", "Adobe Premiere Pro", "ElevenLabs"],
      sourceFile: "Portfolio 4.mp4",
      thumbTime: 2.5,
      previewStart: 2.0,
      video: "assets/videos/crimson-cane-commercial.mp4",
      preview: "assets/previews/crimson-cane-commercial-preview.mp4",
      thumb: "assets/thumbs/crimson-cane-commercial.jpg",
    },
    {
      id: "dhaka-metro-heist",
      portfolioNumber: 3,
      title: "Dhaka Metro Heist — Cinematic Action Short",
      category: "Documentary & Film",
      aspect: "widescreen", // 2.36:1 ultrawide anamorphic
      aspectRatio: "2.36 / 1",
      featured: true,
      durationLabel: "01:21",
      resolutionLabel: "1080p",
      summary:
        "Dark, atmospheric widescreen action short set aboard the Dhaka metro rail, combining AI-assisted visual production, tight pacing, colour mood, and cinematic sound design.",
      tools: ["Adobe Premiere Pro", "Higgsfield with Claude", "ElevenLabs", "Suno AI"],
      sourceFile: "Portfolio 3.mp4",
      thumbTime: 64.0,
      previewStart: 56.0,
      video: "assets/videos/dhaka-metro-heist.mp4",
      preview: "assets/previews/dhaka-metro-heist-preview.mp4",
      thumb: "assets/thumbs/dhaka-metro-heist.jpg",
    },
    {
      id: "path-of-bushido-3d",
      portfolioNumber: 2,
      title: "Path of Bushido — 3D Camera & Parallax Edit",
      category: "Motion & 3D",
      aspect: "9:16",
      aspectRatio: "9 / 16",
      durationLabel: "00:35",
      resolutionLabel: "1080p",
      summary:
        "3D camera animation and multi-plane parallax scene built in After Effects, presented alongside the live 3D viewport and layered timeline breakdown.",
      tools: ["Adobe After Effects", "Adobe Premiere Pro"],
      sourceFile: "Portfolio 2.mp4",
      thumbTime: 6.0,
      previewStart: 4.0,
      video: "assets/videos/path-of-bushido-3d.mp4",
      preview: "assets/previews/path-of-bushido-3d-preview.mp4",
      thumb: "assets/thumbs/path-of-bushido-3d.jpg",
    },
  ],
};
