/**
 * Central site configuration.
 * Edit your identity, links, and Substack integration here.
 */
export default {
  name: "Your Name",
  monogram: "",
  title: "Your Name — Essays & Notes",
  description: "Essays, working notes, and an annotated bookshelf.",
  url: "https://iron-corr.github.io",
  language: "en",

  // Accent palette: Archival Navy (#1F3A5F) (defined in src/styles/tokens.css)
  defaultTheme: "paper", // "paper" | "ink"

  // Primary navigation (keep concise for clean desktop & mobile layout)
  nav: [
    { label: "Essays", href: "/essays/" },
    { label: "Notes", href: "/notes/" },
    { label: "Projects", href: "/projects/" },
    { label: "Bookshelf", href: "/bookshelf/" },
    { label: "Now", href: "/now/" },
  ],

  // Newsletter configuration — ready for Substack integration later
  newsletter: {
    enabled: true,
    provider: "substack", // "substack" | "custom"
    // Set your Substack publication URL when ready, e.g. "https://yourhandle.substack.com"
    substackUrl: "",
    heading: "Correspondence",
    description: "Occasional long-form essays delivered quietly by email, or follow directly via RSS.",
    placeholder: "you@domain.com",
    buttonLabel: "Subscribe",
  },

  // Footer links
  social: [
    { label: "X / Twitter", href: "https://x.com/yourhandle" },
    { label: "GitHub", href: "https://github.com/iron-corr" },
    { label: "Email", href: "mailto:hello@example.com" },
  ],
};
