# Dockerfile - Student Task & Assignment Tracker

# Base image
FROM node:18-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy dependency configs
COPY package*.json ./

# Install dependencies (exclude dev dependencies for production size optimization)
RUN npm ci --omit=dev

# Copy application source code
COPY . .

# Expose server port
EXPOSE 5000

# Set Node environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Start application
CMD ["npm", "start"]
