# Use the official Bun image
FROM oven/bun:latest as base
WORKDIR /app

# Install dependencies
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy source code and build
COPY . .
RUN bun run build

# Set environment variables
ENV NODE_ENV=production

# Expose the port
EXPOSE 3000

# Run the bundled application
CMD ["bun", "run", "dist/index.js"]
