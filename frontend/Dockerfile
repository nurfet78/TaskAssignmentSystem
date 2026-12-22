# syntax=docker/dockerfile:1

# Stage 1: install dependencies and compile the React application.
FROM node:22-alpine AS build

WORKDIR /app

# Copy the lock files first so dependency installation is cached until they change.
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source and create the production bundle.
COPY . .
RUN npm run build

# Stage 2: serve the static bundle and proxy API requests.
FROM nginx:1.27-alpine AS runtime

# The image runs as the unprivileged nginx user. Its main config moves PID/temp
# files to writable /tmp and avoids root-only entrypoint setup scripts.
COPY nginx.conf /etc/nginx/nginx.conf
COPY default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

USER nginx
EXPOSE 8080

ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
