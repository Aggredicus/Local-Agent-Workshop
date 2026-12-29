FROM node@sha256:9e8b1147e80ab337b0f2f41bfac690fea276ca07260da6131096cee403152d63
WORKDIR /opt/law
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund && node node_modules/playwright-core/cli.js install --with-deps chromium --only-shell
USER 1000:1000
