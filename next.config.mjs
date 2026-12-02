/** @type {import('next').NextConfig} */
const nextConfig = {
  // A static site: no server, no database. Everything a job seeker enters stays in their browser.
  output: "export",
  images: { unoptimized: true },
};
export default nextConfig;
