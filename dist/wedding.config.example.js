/**
 * EXAMPLE CONFIGURATION — a reference copy with fictional details. The site never loads this file.
 * To start a new invitation, copy this file over wedding.config.js and edit the copy.
 * Keep the keys and event IDs unchanged. Edit the values inside quotes.
 * Strings are public website content: never put passwords or secrets here.
 */
export const weddingConfig = {
  timeZone: "Asia/Kolkata", // IST. Times always display in this zone.
  defaultLanguage: "en", // "en" or "hi"; guests can switch languages.

  // Public address of the invitation homepage (https, ending in /). The invitation
  // studio uses it as the default "Website address", so links made locally still
  // point at the live site. Leave empty to use the address you are browsing.
  siteUrl: "",

  animations: {
    enabled: true, // Set false to disable decorative motion everywhere.
    intro: true, // Cinematic passport opening on the first visit.
    // Set false while previewing to replay the intro on every refresh.
    introOncePerSession: true,
  },

  // Countdown shown in each event card. Set an event to true to
  // count down to it; false (or leaving it out) hides it. Cards only appear
  // for events the guest's link includes, and disappear once the event is over.
  // A date-only startAt shows calendar days and marks the day without suggesting a start time.
  countdown: {
    wedding: true, // show a countdown to the wedding
    reception: true, // show a countdown to the reception
  },

  // Couple names in English and Hindi.
  couple: {
    partner1: { en: "Aarav", hi: "आरव" },
    partner2: { en: "Ananya", hi: "अनन्या" },
  },

  invitation: {
    message: {
      en: "Join us as we begin our forever.",
      hi: "हमारे नए जीवन की शुरुआत में शामिल हों।",
    },
    // Optional family/host names. Empty strings hide this line.
    hosts: { en: "", hi: "" },
  },

  events: [
    {
      id: "wedding", // DO NOT change: shared links use this ID.
      title: { en: "Wedding Ceremony", hi: "विवाह समारोह" },
      // A full timestamp INCLUDING the +05:30 offset shows the time and enables “Add to calendar”.
      // "2027-02-25T19:00:00+05:30" = 25 Feb 2027, 7 PM IST.
      // "2027-02-25" shows the date only; null means “Details coming soon”.
      startAt: "2027-02-25T19:00:00+05:30",
      endAt: "2027-02-25T23:30:00+05:30", // Optional. If provided, must be later than startAt.
      venue: {
        city: { en: "Lucknow", hi: "लखनऊ" }, // Optional city shown in previews and messages.
        name: { en: "Ceremony Venue", hi: "विवाह स्थल" },
        address: { en: "", hi: "" },
        mapsUrl: "", // HTTPS Google Maps share link, e.g. https://maps.app.goo.gl/...
        // Google Maps → Share → Embed a map → copy ONLY the iframe src URL.
        // Example: https://www.google.com/maps/embed?pb=...
        // Paste the complete URL with ordinary &, not HTML-encoded &amp;.
        mapsEmbedUrl: "",
      },
      dressCode: { en: "", hi: "" }, // Optional.
    },
    {
      id: "reception", // DO NOT change.
      title: { en: "Reception", hi: "स्वागत समारोह" },
      startAt: "2027-02-27", // Date only: shows the date, hides the time and calendar button.
      endAt: null,
      venue: {
        city: { en: "Lucknow", hi: "लखनऊ" }, // Optional city shown in previews and messages.
        name: { en: "Reception Venue", hi: "स्वागत समारोह स्थल" },
        address: { en: "", hi: "" },
        mapsUrl: "",
        mapsEmbedUrl: "",
      },
      dressCode: { en: "", hi: "" },
    },
  ],

  rsvp: {
    // Your reply number is public through the WhatsApp button.
    // Country code + number, digits only, e.g. "91" followed by the 10-digit mobile number.
    // Leave empty to hide reply buttons. No messages are sent automatically.
    whatsappNumber: "",
  },

  media: {
    // Included fictional wedding illustration. Replace with your own asset if desired.
    illustrationUrl: "assets/wedding-illustration.jpg",
    // Optional: place an audio file in dist/assets, then set its path here.
    // Example: "assets/our-song.mp3". Audio always starts OFF, even after refresh.
    soundtrackUrl: "",
  },
};
