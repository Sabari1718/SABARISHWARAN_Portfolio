// One-off asset preparation: crops / resizes the owner's own source images
// into web-optimised files under public/images. Re-run with: node scripts/prepare-assets.mjs
import sharp from "sharp";
import path from "node:path";

const [, , downloads, desktop, uploads] = process.argv;
const out = (p) => path.join("public/images", p);

const poster = path.join(downloads, "road.png");
const tasks = [
  // RoadBuddy launch poster (full) + crops
  sharp(poster).jpeg({ quality: 82, mozjpeg: true }).toFile(out("projects/roadbuddy-poster.jpg")),
  sharp(poster).extract({ left: 55, top: 215, width: 145, height: 140 }).resize(290).png().toFile(out("projects/roadbuddy-logo.png")),
  sharp(poster).extract({ left: 824, top: 215, width: 147, height: 140 }).resize(290).png().toFile(out("projects/roadbuddy-partner-logo.png")),
  sharp(poster).extract({ left: 262, top: 485, width: 256, height: 680 }).resize(512).jpeg({ quality: 85, mozjpeg: true }).toFile(out("projects/roadbuddy-app.jpg")),
  sharp(poster).extract({ left: 530, top: 630, width: 258, height: 585 }).resize(516).jpeg({ quality: 85, mozjpeg: true }).toFile(out("projects/roadbuddy-partner-app.jpg")),
  // EasyGo app icon
  sharp(path.join(downloads, "easygo logo.png")).resize(720).jpeg({ quality: 86, mozjpeg: true }).toFile(out("projects/easygo-icon.jpg")),
  // Kaashta Crafts storefront artwork
  sharp(path.join(desktop, "kaashtacrafts/public/banner1.jpg")).jpeg({ quality: 84, mozjpeg: true }).toFile(out("projects/kaashta-banner.jpg")),
  sharp(path.join(desktop, "kaashtacrafts/public/banner1.jpg")).extract({ left: 440, top: 0, width: 584, height: 328 }).jpeg({ quality: 84, mozjpeg: true }).toFile(out("projects/kaashta-card.jpg")),
  sharp(path.join(desktop, "kaashtacrafts/public/hero_wood.png")).resize(1024).jpeg({ quality: 80, mozjpeg: true }).toFile(out("projects/kaashta-workshop.jpg")),
  sharp(path.join(downloads, "kaashta logo .jpeg")).extract({ left: 440, top: 330, width: 720, height: 560 }).resize(480).png().toFile(out("projects/kaashta-logo.png")),
  // Profile photo
  sharp(path.join(uploads, "profile-1787929795665-119150388.jpg")).jpeg({ quality: 90, mozjpeg: true }).toFile(out("profile/sabarishwaran.jpg")),
];
const res = await Promise.all(tasks);
console.log(res.map((r) => `${r.width}x${r.height} ${r.size}b`).join("\n"));
