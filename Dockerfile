ARG NODE_IMAGE=node:24.22.1-alpine

FROM ${NODE_IMAGE} AS runner
WORKDIR /app

ENV APP_ENV=${APP_ENV}

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup -S -g 1001 nodejs \
  && adduser -S -u 1001 -G nodejs itleader

COPY .next/standalone ./standalone
COPY .next/static ./standalone/.next/static
COPY public ./standalone/public

RUN chown -R itleader:nodejs /app
USER itleader

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT []
CMD ["node", "--max-http-header-size=65536", "standalone/server.js"]