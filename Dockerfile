# syntax=docker/dockerfile:1
FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1 HUSKY=0
RUN npm install -g pnpm@12.21.0
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
# next.config.ts turns these into the next/image allow-list at build time, so they must be known here (build stage only,
# they do not reach the run image). Runtime values are still set on the service.
ARG API_BASE_URL=
ARG STRAPI_API_URL=
ARG NEXT_PUBLIC_STRAPI_URL=
ARG IMAGE_HOSTS=
# "true" turns on base64 Server Action bodies in the browser (see src/lib/waf-safe/codec.ts); inlined into the client bundle.
ARG NEXT_PUBLIC_WAF_SAFE_ACTIONS=
# Firebase web app settings for push notifications (public client values). Push stays off unless all five are set.
ARG NEXT_PUBLIC_FIREBASE_API_KEY=
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID=
ARG NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
ARG NEXT_PUBLIC_FIREBASE_APP_ID=
ARG NEXT_PUBLIC_FIREBASE_VAPID_KEY=
ENV NEXT_PUBLIC_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY NEXT_PUBLIC_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID NEXT_PUBLIC_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID NEXT_PUBLIC_FIREBASE_VAPID_KEY=$NEXT_PUBLIC_FIREBASE_VAPID_KEY
# Google Analytics: the GA4 measurement ID (G-…) and, if used, the GTM container (GTM-…). Inlined into the page; empty = no analytics.
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID=
ARG NEXT_PUBLIC_GTM_ID=
ARG NEXT_PUBLIC_GA_DEBUG=
ENV NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID NEXT_PUBLIC_GTM_ID=$NEXT_PUBLIC_GTM_ID NEXT_PUBLIC_GA_DEBUG=$NEXT_PUBLIC_GA_DEBUG
ENV API_BASE_URL=$API_BASE_URL STRAPI_API_URL=$STRAPI_API_URL NEXT_PUBLIC_STRAPI_URL=$NEXT_PUBLIC_STRAPI_URL IMAGE_HOSTS=$IMAGE_HOSTS NEXT_PUBLIC_WAF_SAFE_ACTIONS=$NEXT_PUBLIC_WAF_SAFE_ACTIONS
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:24-alpine AS run
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY --chown=app:app scripts/launcher.mjs scripts/waf-safe-proxy.mjs scripts/method-guard.mjs ./
USER app
EXPOSE 3000
# The launcher runs server.js, behind the decoding proxy only when WAF_SAFE_PROXY=true.
CMD ["node", "launcher.mjs"]
