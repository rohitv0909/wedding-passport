/**
 * YOUR WEDDING DETAILS — edit this file, save, then refresh the local preview.
 * For the shared website, publish the updated dist folder after each change.
 * dist is the website source in this project. Do not delete it as build output.
 * Keep the keys and event IDs unchanged. Edit the values inside quotes.
 * Strings are public website content: never put passwords or secrets here.
 */
export const weddingConfig = {
  timeZone: "Asia/Kolkata", // IST. Times always display in this zone.
  defaultLanguage: "en", // "en" or "hi"; guests can switch languages.

  // TEMPLATE NAMES — replace both English and Hindi versions.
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
      // Replace null with an ISO timestamp, INCLUDING the timezone offset.
      // Example: "2027-02-25T19:00:00+05:30" = 25 Feb 2027, 7 PM IST.
      // null means “Details coming soon”; calendar downloads stay hidden.
      startAt: null,
      endAt: null, // Optional. If provided, must be later than startAt.
      venue: {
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
      startAt: null, // Example: "2027-02-28T19:00:00+05:30"
      endAt: null,
      venue: {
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
    // Country code + number, digits only. Example format: "91XXXXXXXXXX".
    // Leave empty to hide reply buttons. No messages are sent automatically.
    whatsappNumber: "",
  },

  media: {
    // Included fictional wedding illustration. Replace with your own asset if desired.
    illustrationUrl: "assets/wedding-illustration.png",
    // Optional: place an audio file in dist/assets, then set its path here.
    // Example: "assets/our-song.mp3". Audio always starts OFF, even after refresh.
    soundtrackUrl: "",
  },
};
