/** The footer's closing words (admin → Footer). Until that row is saved the original text shows; a saved empty field hides its line. */
export const FOOTER_ENDING_KEY = "footer-ending";
export const FOOTER_ENDING_DEFAULTS = {
  eyebrow: "EVERY DREAM HAS A STORY",
  line1: "ONCE, I DREAMED OF BEING HERE.",
  line2: "NOW, I DREAM EVEN BIGGER.",
  paragraph: "The struggles shaped me. The dreams kept me going. And the journey is far from over.",
  closing: "TO BE CONTINUED...",
};
export type FooterEnding = typeof FOOTER_ENDING_DEFAULTS;
