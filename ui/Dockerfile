FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY storybook/package.json storybook/
COPY ui/package.json ui/
RUN npm ci

COPY storybook/ storybook/
COPY ui/ ui/
RUN npm run build:ui

FROM nginx:alpine AS runtime
COPY ui/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/ui/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
