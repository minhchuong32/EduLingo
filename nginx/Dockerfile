# Build stage for Frontend
FROM node:20-alpine AS build-frontend
WORKDIR /app
# Copy package files first
COPY FrontEnd/package*.json ./
# Install dependencies
RUN npm ci

# Copy the rest of the frontend source
COPY FrontEnd/ ./
# Build the production bundle
RUN npm run build

# Final stage: Nginx
FROM nginx:alpine
# Copy built assets to Nginx
COPY --from=build-frontend /app/dist /usr/share/nginx/html
# Copy custom Nginx configuration
COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
