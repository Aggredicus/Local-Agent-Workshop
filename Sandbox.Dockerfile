FROM node@sha256:9e8b1147e80ab337b0f2f41bfac690fea276ca07260da6131096cee403152d63
ARG REVISION
LABEL org.opencontainers.image.revision=$REVISION
WORKDIR /law
COPY . .
ENV LOCALAPPDATA=/tmp/law HOME=/tmp npm_config_offline=true npm_config_update_notifier=false
USER 1000:1000
HEALTHCHECK --interval=30s --start-interval=2s --timeout=4s --start-period=8s --retries=3 CMD ["node","sandbox-health.mjs"]
CMD ["node","server.mjs"]
