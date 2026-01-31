/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [
      'images.unsplash.com',
      'stock.adobe.com',
      'example.com',
      'via.placeholder.com'
    ],
    unoptimized: true, // For development - allows any external image
  },
}

module.exports = nextConfig