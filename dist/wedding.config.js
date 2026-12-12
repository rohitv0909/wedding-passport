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

  // Public address of the invitation homepage (https, ending in /). The invitation
  // studio uses it as the default "Website address", so links made locally still
  // point at the live site. Leave empty to use the address you are browsing.
  siteUrl: "https://rohitverma.site/wedding-invitation/",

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
    partner1: { en: "Rohit", hi: "रोहित" },
    partner2: { en: "Riya", hi: "रिया" },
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
      // Date confirmed; time is still to be confirmed.
      // When the time is known, replace this with a full IST timestamp.
      // Format example only: "2027-01-28T19:00:00+05:30" = 7 PM IST.
      // YYYY-MM-DD shows the date only; null means “Details coming soon”.
      // Calendar downloads appear only after a start time is supplied.
      startAt: "2027-01-28",
      endAt: null, // Optional. If provided, must be later than startAt.
      venue: {
        city: { en: "Lucknow", hi: "लखनऊ" }, // Optional city shown in previews and messages.
        name: { en: "Kashi Palace", hi: "काशी पैलेस" },
        address: {
          en: "NH-56, Sultanpur Road, Kabirpur, Gosaiganj, Lucknow, Uttar Pradesh 226501",
          hi: "एनएच-56, सुल्तानपुर रोड, कबीरपुर, गोसाईंगंज, लखनऊ, उत्तर प्रदेश 226501",
        },
        mapsUrl: "https://maps.app.goo.gl/YaGUGRqyZ8jVaYs67", // HTTPS Google Maps share link, e.g. https://maps.app.goo.gl/...
        // Google Maps → Share → Embed a map → copy ONLY the iframe src URL.
        // Example: https://www.google.com/maps/embed?pb=...
        // Paste the complete URL with ordinary &, not HTML-encoded &amp;.
        mapsEmbedUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6066.419553807661!2d81.06667089999999!3d26.7783604!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x399be41922e1e45f%3A0xab7f2880efa8d431!2sKashi%20Prassad%20Verma%20Palace!5e1!3m2!1sen!2sin!4v1791051388837!5m2!1sen!2sin",
      },
      dressCode: { en: "", hi: "" }, // Optional.
    },
    {
      id: "reception", // DO NOT change.
      title: { en: "Reception", hi: "स्वागत समारोह" },
      startAt: "2027-01-30", // Date confirmed; add an IST time when known.
      endAt: null,
      venue: {
        city: { en: "Lucknow", hi: "लखनऊ" }, // Optional city shown in previews and messages.
        name: { en: "Kalyan Mandap, Sector 1, Vikas Nagar", hi: "कल्याण मंडप, सेक्टर 1, विकास नगर" },
        address: {
          en: "1/209, Vikas Nagar Rd, Sector 1, Vikas Nagar, Lucknow, Uttar Pradesh 226022",
          hi: "1/209, विकास नगर रोड, सेक्टर 1, विकास नगर, लखनऊ, उत्तर प्रदेश 226022",
        },
        mapsUrl: "https://maps.app.goo.gl/nEJoNXMBnDMNWu5M7",
        mapsEmbedUrl: "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d1273.9457056065146!2d80.95630945331226!3d26.899349798576115!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x399957c44814bd29%3A0xf627333da18d9828!2sKalyan%20Mandap!5e1!3m2!1sen!2sin!4v1791051219726!5m2!1sen!2sin",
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
    illustrationUrl: "assets/wedding-illustration.jpg",
    // Optional: place an audio file in dist/assets, then set its path here.
    // Example: "assets/our-song.mp3". Audio always starts OFF, even after refresh.
    soundtrackUrl: "",
  },
};
