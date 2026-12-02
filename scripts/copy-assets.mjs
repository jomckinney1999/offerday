// Serves the pdf.js worker from our own domain (used to read an uploaded resume PDF), so no CDN is involved.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
cpSync("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/vendor/pdf.worker.min.mjs");
console.log("copied pdf.js worker into public/vendor");
