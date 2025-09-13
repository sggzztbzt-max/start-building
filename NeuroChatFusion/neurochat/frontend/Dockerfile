# Frontend Dockerfile using nginx
FROM nginx:1.25-alpine

ARG NGINX_PORT=8080
ENV NGINX_PORT=${NGINX_PORT}

# Copy app static files
WORKDIR /usr/share/nginx/html
COPY index.html ./
COPY script.js ./
COPY style.css ./

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=5s --retries=5 CMD wget -qO- http://localhost:8080/healthz || exit 1

CMD ["/bin/sh", "-c", "nginx -g 'daemon off;'"]
