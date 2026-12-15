# Live end-to-end tests

These tests drive the web app in a real browser against a real local API, database, mail catcher and S3 store. Nothing is mocked, so they catch bugs that the unit tests can't: auth and sessions, uploads, invitations, chat, billing pages and layout on desktop and phone sizes.

They never touch production or staging. Don't point them at `api/.env`, which holds production settings.

## What runs locally

| Service | Container | Address |
| --- | --- | --- |
| MongoDB 7 (replica set, needed for transactions) | `memento-e2e-mongo` | `127.0.0.1:27027` |
| Redis (database 5) | `tear-redis` | `127.0.0.1:6391` |
| Mail catcher (Mailpit) | `memento-e2e-mail` | SMTP `127.0.0.1:1026`, API `127.0.0.1:8026` |
| S3 mock | `memento-e2e-s3` | `127.0.0.1:9100`, buckets `memento-e2e` and `memento-e2e-backup` |

```sh
docker run -d --name memento-e2e-mongo -p 127.0.0.1:27027:27017 mongo:7 --replSet rs0 --bind_ip_all
docker exec memento-e2e-mongo mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"127.0.0.1:27017"}]})'
docker run -d --name tear-redis -p 127.0.0.1:6391:6379 redis:8-alpine redis-server --save '' --appendonly no
docker run -d --name memento-e2e-mail -p 127.0.0.1:1026:1025 -p 127.0.0.1:8026:8025 \
  -e MP_SMTP_TLS_CERT=sans:localhost -e MP_SMTP_TLS_KEY=sans:localhost -e MP_SMTP_AUTH_ACCEPT_ANY=1 axllent/mailpit
docker run -d --name memento-e2e-s3 -p 127.0.0.1:9100:9090 -e COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS=memento-e2e,memento-e2e-backup adobe/s3mock
```

## The API

Create an env file outside the repo (for example `/tmp/memento-e2e/api.env`, mode 600) with local values only:

```sh
NODE_ENV=development
MEMENTO_ENV=local
PORT=3100
JWT_SECRET=<random>
MONGODB_URL=mongodb://127.0.0.1:27027/memento_e2e?replicaSet=rs0&directConnection=true
REDIS_URL=redis://127.0.0.1:6391/5
MAIL_HOST=127.0.0.1
MAIL_PORT=1026
MAIL_USER=e2e
MAIL_PASSWORD=e2e
MAIL_FROM_ADDRESS=noreply@e2e.local
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3100
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8081
AWS_ACCESS_KEY_ID=e2e
AWS_SECRET_ACCESS_KEY=e2e
AWS_S3_BUCKET_NAME=memento-e2e
AWS_REGION=us-east-1
HETZNER_ENDPOINT=http://127.0.0.1:9100
HETZNER_ACCESS_KEY_ID=e2e
HETZNER_SECRET_ACCESS_KEY=e2e
HETZNER_BUCKET_NAME=memento-e2e-backup
STAGING_AUTO_PRO=false
FILE_URL_SIGNING_KEYS=e2e:<random>
IAP_TOKEN_ENCRYPTION_KEY=<random>
```

Chat and story titles need real AI provider keys (`GEMINI_*`, `OPENROUTER_*`, `GROQ_*` and the like). Copy only those. Leave out the Supermemory key, Polar, and every production database, mail and storage value.

The API's S3 clients need pointing at the mock. Save this preload outside the repo, for example as `/tmp/memento-e2e/s3-local.cjs`:

```js
const s3 = require(require.resolve('@aws-sdk/client-s3', {paths: [process.cwd()]}));
class LocalS3Client extends s3.S3Client {
  constructor(config = {}) {
    super({...config, endpoint: 'http://127.0.0.1:9100', forcePathStyle: true, region: 'us-east-1'});
  }
}
Object.defineProperty(s3, 'S3Client', {value: LocalS3Client, configurable: true, enumerable: true, writable: true});
```

Then start the API and worker from `api/`:

```sh
export DOTENV_CONFIG_PATH=/tmp/memento-e2e/api.env
export NODE_TLS_REJECT_UNAUTHORIZED=0   # the mail catcher's certificate is self-signed
export NODE_OPTIONS="--dns-result-order=ipv4first --require /tmp/memento-e2e/s3-local.cjs"
npx ts-node --transpile-only src/index.ts &
npx ts-node --transpile-only src/workers/index.ts &
```

The API has no `/api` prefix locally: routes are `http://localhost:3100/auth/login` and so on.

## The web app

```sh
VITE_API_BASE_URL=http://localhost:3100 VITE_PUBLIC_POSTHOG_KEY= VITE_SENTRY_DSN= npx vite --port 5173 --strictPort
```

## Running

```sh
npx playwright test -c playwright.live.config.ts                       # everything, desktop and phone
npx playwright test -c playwright.live.config.ts --project=desktop     # desktop only
npx playwright test -c playwright.live.config.ts -g "two-factor"       # by name
```

Tests tagged `@mobile` also run at phone size. When two runs happen at once, give each its own `--output` folder, because Playwright clears its output folder at the start of a run.

The helpers in `support.ts` create verified accounts through the API and the mail catcher, and clear the local rate limits in Redis between steps.

The time-capsule delivery test is skipped while capsules are switched off in the app.
