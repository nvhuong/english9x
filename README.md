# English9x

Nền tảng học & luyện thi **6 hệ thống chứng chỉ ngoại ngữ quốc tế & quốc gia** (**TOEIC L&R**, **TOEIC S&W**, **IELTS Academic/GT**, **TOEFL iBT**, **VSTEP B1–B2–C1 Bộ GD&ĐT**, **British Council Aptis ESOL**; B2C + B2B). Spec: `docs/superpowers/specs/2026-11-06-english9x-design.md`.

| Path | What |
|---|---|
| `backend/e9x-domain` | Pure-Java business core (no Spring/JPA) |
| `backend/e9x-app` | Spring Boot 3.5 + Spring Modulith; serves the React build; Flyway migrations |
| `backend/db-tests` | SQL tests for Row-Level Security (`scripts/test-db.sh`) |
| `frontend` | React 18 + TypeScript (Vite, Vitest, ESLint) |
| `e2e` | Playwright (specs F01-F58 arrive feature by feature) |
| `infra` | Docker Compose, Caddy, backup, fake Gemini / fake Telegram |

## Quickstart: Vận hành một chạm (One-Click Operations)

### A. Trên Windows PowerShell (Chạy trực tiếp không cần Docker Desktop)

```powershell
# 1. Khởi động toàn bộ hệ thống (PostgreSQL, S3 Media, Mailpit, AI Grader, Spring Boot + React, Caddy)
.\start.ps1             # hoặc .\start.ps1 -Build nếu vừa chỉnh sửa code

# 2. Nạp dữ liệu mẫu 6 chứng chỉ, 8 khoá học đa chương, 93 dạng bài, 12 đề Full/Mini & dọn sạch rác E2E
.\seed.ps1

# 3. Kiểm tra sức khoẻ dịch vụ & thống kê dữ liệu
.\status.ps1

# 4. Dừng dịch vụ
.\stop.ps1
```

Truy cập ngay trên trình duyệt:
- **Không cảnh báo chứng chỉ SSL (Mở dùng ngay)**: **`http://localhost:8080`** (hoặc **`http://localhost`**)
- **HTTPS chuẩn**: **`https://localhost`** hoặc **`https://localhost:8443`**
- **Hộp thư xác thực cục bộ (Mailpit)**: **`http://localhost:8025`** *(ngoài ra trên giao diện `/login`, `/register` và `/orders/:code` đều hỗ trợ nút **Đăng nhập mẫu 1 chạm**, **Xác thực Email 1 chạm** & **Đối soát VietQR tức thì**)*

### B. Trên Linux / macOS / Docker Compose

```bash
# 1. Khởi động toàn bộ hệ thống (tự động cấu hình .env, start containers, chờ healthy)
./start.sh          # hoặc: make start

# 2. Nạp dữ liệu mẫu toàn diện (Tài khoản, Tổ chức B2B, Khóa học, Đề thi, Đánh giá năng lực)
./seed.sh           # hoặc: make seed

# 3. Kiểm tra trạng thái và thống kê dữ liệu
./status.sh         # hoặc: make status

# 4. Xem log Backend thời gian thực
./logs.sh           # hoặc: make logs

# 5. Dừng hoặc Khởi động lại hệ thống
./stop.sh           # hoặc: make stop
./restart.sh        # hoặc: make restart

# 6. Reset sạch sẽ hệ thống và tạo mới dữ liệu từ đầu
./reset.sh          # hoặc: make reset
```

### Bảng tài khoản mẫu để đăng nhập (Mật khẩu chung: `Password123!` hoặc bấm 1 chạm tại `/login`):

| Vai trò (Role) | Email đăng nhập | Quyền hạn và Dữ liệu có sẵn |
|---|---|---|
| **Học viên mẫu (Đủ 6 chứng chỉ + AI)** | `hocvien@english9x.vn` | **LEARNER**: Đã mở sẵn cả 8 khóa học thuộc 6 chứng chỉ (`TOEIC`, `TOEIC_SW`, `IELTS`, `TOEFL`, `VSTEP`, `APTIS`) + Gói AI toàn tài khoản |
| **Quản trị viên tối cao** | `admin@english9x.vn` | **SYS_ADMIN**: Quản trị toàn hệ thống, nhập gói đề CSV/JSON+ZIP (`/admin/exam-import`), phê duyệt B2B & đơn hàng |
| **Tác giả soạn đề (6 kỳ thi)** | `author@english9x.vn` | **AUTHOR**: Soạn bài học, câu hỏi & đề thi cho cả 6 chứng chỉ trong CMS |
| **Kiểm duyệt viên (6 kỳ thi)** | `reviewer@english9x.vn` | **REVIEWER**: Duyệt đề thi và phát hành phiên bản mới cho cả 6 chứng chỉ |
| **Giáo viên chấm bài (6 kỳ thi)** | `teacher@english9x.vn` | **TEACHER**: Chấm bài tự luận Writing & Speaking cho cả 6 chứng chỉ |
| **Admin Trung tâm B2B** | `admin@vinastar.edu.vn` | **ORG_ADMIN**: Quản trị Trung Tâm Anh Ngữ VinaStar |
| **Giáo viên Trung tâm B2B** | `teacher@vinastar.edu.vn` | **TEACHER**: Giáo viên trực thuộc VinaStar |
| **Học viên Trung tâm B2B** | `student@vinastar.edu.vn` | **LEARNER**: Học viên trực thuộc VinaStar |

---

## Prerequisites
Java 21, Maven 3.9, Node 22, pnpm 10, Docker (Testcontainers and Compose).

## Verify everything
```bash
./scripts/verify.sh
```
Runs `mvn -B verify` (unit, Modulith structure, PostgreSQL 16 integration tests, backup and restore through the real scripts), the fake-server tests,
frontend `lint`, `test`, `build`, the E2E coverage gate (`scripts/check-e2e-coverage.mjs`) and `scripts/test-infra.sh` (Compose's required settings, the preflight, a real Caddy's limits).
Until wave W10 the gate is reported as `coverage-progress N/58` and does not fail the run;
`E9X_E2E_GATE=strict ./scripts/verify.sh` makes an incomplete gate fail.

## Run the stack
From a clean checkout, with ports 80 and 443 free (the first start builds the images):
```bash
cp infra/.env.example infra/.env
sed -i.bak "s/^E9X_JWT_SECRET=.*/E9X_JWT_SECRET=$(openssl rand -hex 32)/" infra/.env && rm infra/.env.bak
docker compose --env-file infra/.env -f infra/docker-compose.yml up --build -d --wait     # app, postgres, minio, caddy, backup
curl -k https://localhost/actuator/health                                                 # Caddy internal certificate (accept it in a browser, or curl -k)
```
Without `infra/.env` Compose stops at once and says which setting is missing. `infra/.env.example` explains each one and how to generate it. Its mail host, `mail.invalid`, lets the stack start and delivers nothing; to read the mail use the overlay:
```bash
# dev / E2E overlay: + mailpit (UI :8025; the app sends SMTP on the Compose network), fake-telegram (:8081), fake-gemini (:8082), fake-oidc (:8083, a fake "Google"); override with
# E9X_MAILPIT_PORT / E9X_FAKE_TELEGRAM_PORT / E9X_FAKE_GEMINI_PORT / E9X_FAKE_OIDC_PORT. Needs E9X_E2E_SEED_SECRET too (scripts/e2e.sh generates its own). The overlay also turns on Spring profile `e2e` (POST /api/test/seed/*).
docker compose --env-file infra/.env -f infra/docker-compose.yml -f infra/docker-compose.e2e.yml up --build -d
docker compose --env-file infra/.env -f infra/docker-compose.yml -f infra/docker-compose.e2e.yml down -v
```
Run the Playwright suite against the real stack with one command (clean database every run, always torn down, needs host ports 80/443 free):
```bash
./scripts/e2e.sh                          # everything; extra arguments go to Playwright, e.g. specs/_smoke.spec.ts or -g "language"
./scripts/e2e.sh --keep specs/common      # leave the stack up to debug (https://localhost, Mailpit UI), then: ./scripts/e2e.sh --down
```
Videos and traces land in `e2e/test-results`, the HTML report in `e2e/playwright-report`. It is not part of `verify.sh` (too slow); CI runs it as the non-blocking job `e2e`.

The default credentials in `infra/docker-compose.yml` are for localhost only: with `E9X_DOMAIN` set to anything else, the service `preflight` refuses to start the stack while any of them is in use, and names which. In production set
`POSTGRES_PASSWORD`, `E9X_FLYWAY_PASSWORD` (role `e9x_owner`, migrations), `E9X_DB_PASSWORD` (role `e9x_app_login`, the app), `E9X_WORKER_DB_PASSWORD` (role `e9x_worker_login`, background jobs), `E9X_GRADER_DB_PASSWORD` (role `e9x_grader_login`, automatic scoring), `MINIO_ROOT_PASSWORD`, `E9X_MINIO_SECRET_KEY` (the application's own key to the media bucket), `E9X_DOMAIN` (public host name), `E9X_GEMINI_API_KEY` in the environment
or the git-ignored `infra/.env`. Application settings (spec §15.1) are keys in `backend/e9x-app/src/main/resources/application.yml`
and can be overridden by environment variables.

Caddy accepts a request body of at most 10 MB under `/api`, 1 MB on the Telegram webhook, and 600 MB only on the two upload routes (`/api/cms/media`, `/api/cms/import`). A new upload route must be added in `infra/Caddyfile`.

### Media (P2.2, F12)
Uploads go to a **private** MinIO bucket (`E9X_MINIO_BUCKET`, default `e9x-media`); nothing publishes MinIO's ports. The one-shot service `minio-init` (`infra/minio/init.sh`, safe to run twice) creates the bucket and gives the app **its own key, limited to that bucket** (`E9X_MINIO_ACCESS_KEY` / `E9X_MINIO_SECRET_KEY`), so the app never holds the MinIO root credentials. The app also creates the bucket at start-up when it is missing. The type of a file is decided from its bytes (not its name or declared type), the length of audio and video is read by `ffprobe` (a static build copied into the app image, pinned by digest), and a file ffprobe cannot read is refused.

The browser opens a file through a link the app signs (SigV4, `e9x.media.url-ttl`, 10 minutes) for the **public** address, `https://$E9X_DOMAIN/<bucket>/<id>?X-Amz-...`. Caddy forwards exactly that shape (GET, one bucket, one object key, with a signature in the query) to MinIO and nothing else, so the page needs no extra CSP source and MinIO's admin API, console and other buckets stay unreachable. **Caddy must keep the Host header the client sent**: that is what the signature covers, so never add `header_up Host {upstream_hostport}` to that route (`scripts/test-infra.sh` measures that it breaks every link). Who may open a file is decided by the database (the author or reviewer of the file's exam, in the owner's context); learners are refused until P3.1.

### Existing volumes
No upgrade path is promised across development volumes: `down -v` starts clean. A volume from before P1.3 has its tables owned by the superuser; one taken between the merges of `V202611070002` and the lower-numbered `V202611070001` fails Flyway validation (out-of-order is off). To keep that from recurring, parallel tasks of a wave take their migration version when they merge, not when they start; the version must sort after everything already merged.

## Backup and restore
The service `backup` writes `pg-<UTC stamp>.sql.gz` to the `backups` volume at start-up and every 24h, keeping `E9X_BACKUP_RETENTION` (14), with a mirror of the media bucket beside it (`minio/`, made by `mc mirror` over the S3 API: only complete objects, deletions followed). The dump has no owners in it: **the login that restores it becomes the owner of everything, so it must be `e9x_owner`, on a volume prepared by `01-roles.sh`**. Restored as the superuser the app cannot start (`flyway_schema_history` is out of `e9x_owner`'s reach, measured in `BackupRestoreIT`), and `infra/backup/restore.sh` refuses it.
```bash
C="docker compose --env-file infra/.env -f infra/docker-compose.yml"
R="docker compose -p english9x-restored --env-file infra/.env -f infra/docker-compose.yml"   # a new project: new, empty volumes; the old database stays until you are sure
$C exec -T backup sh -c 'ls -1 /backups/pg-*.sql.gz'                              # pick a dump
mkdir -p restore && $C cp backup:/backups/pg-<stamp>.sql.gz restore/
$C stop app caddy backup                                                          # frees ports 80 and 443
$R up -d --wait postgres                                                          # a new volume: 01-roles.sh runs with the passwords in infra/.env
$R run --rm --no-deps -v "$PWD/restore:/restore:ro" --entrypoint /usr/local/bin/restore.sh backup /restore/pg-<stamp>.sql.gz
$R up --build -d --wait                                                           # the app's Flyway validates what was restored and goes on from there
```
This path (new project, new volumes) was drilled from a fresh clone, on the real images. The dump has a checksum beside it (`pg-<stamp>.sql.gz.sha256`) and the service `backup` is healthy only while the newest dump is younger than `E9X_BACKUP_MAX_AGE_MIN` (1560 min = 26h) and matches it (`infra/backup/healthcheck.sh`; `docker compose ps` shows it).
`restore.sh` takes one file, runs in one transaction and refuses a database that already has tables. `BackupRestoreIT` (in `mvn verify`, so in `verify.sh` and CI's `backend`) backs up, restores into a fresh volume and starts the application on it.

### Media (MinIO)
The mirror in the `backups` volume (`minio/`, `infra/backup/mirror-media.sh`, tested against a real MinIO in `scripts/test-infra.sh`) is restored through the S3 API, never by copying files into MinIO's data directory: `infra/backup/restore-media.sh [<mirror dir>]` makes the bucket if needed (`mc mb --ignore-existing`), refuses one that already holds objects (`E9X_RESTORE_MEDIA_FORCE=1` overrides), runs `mc mirror --overwrite` and checks the object count. Run it after `minio-init` (which makes the application's key and the bucket policy):
```bash
$R run --rm --no-deps -v "$PWD/restore:/restore:ro" --entrypoint /usr/local/bin/restore-media.sh backup /restore/minio
```
(`restore/minio` is the `minio/` directory copied out with the dump, as above; with the volume itself mounted it is `restore-media.sh` without an argument.)

### Restore drill, in place (staging VPS only)
Removing the old `english9x_pgdata` volume and restoring under the same project name is a script: `infra/backup/drill-restore-inplace.sh`. It makes a fresh backup and copies the `backups` volume to `./restore-drill/`, fingerprints the database (exact row count of every table) and the bucket (object keys and size), stops the stack, removes **only** `english9x_pgdata` and `english9x_miniodata` (never `down -v`: the `backups` volume stays), starts an empty postgres and MinIO, runs `restore.sh` and `restore-media.sh`, starts the whole stack (`up --build -d --wait`, so Flyway validates what was restored) and diffs the fingerprints; exit 0 only when they are equal.
```bash
E9X_DRILL_DRY_RUN=1 E9X_DRILL_CONFIRM=delete-english9x-volumes infra/backup/drill-restore-inplace.sh   # prints the steps, runs nothing
E9X_DRILL_CONFIRM=delete-english9x-volumes infra/backup/drill-restore-inplace.sh                          # STAGING ONLY: deletes the data volumes
```
Status: written, its refusal and dry run are tested without Docker (`scripts/test-infra.sh --no-docker`); **not yet run against a real stack**. A person runs it once on the staging VPS before the first release and keeps the output.

## Load test (k6)
`infra/k6/exam-50.js`: 50 learners at once log in (`/api/auth/login`), start an attempt on a published test version, save answers (`PUT .../responses/{questionId}`), finish a section and submit, over the real API. Thresholds: `http_req_failed` under 1%, p95 of the save endpoint under 800 ms (the script exits non-zero when one is crossed). It needs 50 existing learner accounts with an entitlement to the test (`load1@example.com` ... `load50@example.com`, one password) and a stack where the login rate limit does not stop 50 sign-ins from one address (run it from the staging network, or against the e2e stack).
```bash
k6 run -e BASE_URL=https://staging.example.com -e TEST_VERSION_ID=<published test version id> \
       -e USER_EMAIL_PATTERN='load{n}@example.com' -e USER_PASSWORD=<password> infra/k6/exam-50.js
```
Optional: `-e USERS=50`, `-e SAVES_PER_SECTION=10`, `-e INSECURE_TLS=1` (an internal certificate). Not yet run: it needs a stack and k6 (W10 operations list).

## Threat model: what `e9x_app` can do
Row-Level Security and the definer functions protect against a wrong query and a missing check, not against an attacker who can run arbitrary statements as the request role. By design, one compromised statement as `e9x_app` can still read bcrypt hashes (`auth_login_lookup`), issue a reset and mint a refresh token (the other `auth_*` functions, which the pre-authentication flows need), set the `app.*` session settings that RLS reads, and write rows to `event_publication` and `jobs`. So the real boundary of the model is **parameterised SQL**: no statement is ever built from input. The tenant boundary inside that is what the leak sweep (`RlsLeakSweepIT`) tests. Secrets in the app's environment (Flyway's password, `E9X_JWT_SECRET`) are out of RLS's reach too; moving Flyway out of the app process is carried in the plan (P6.5).

## Database roles (Row-Level Security)
Flyway migrates as `e9x_owner` (owns every table); the app runs as `e9x_app_login`, which inherits `e9x_app`, owns nothing and
cannot bypass RLS (startup fails otherwise). `infra/postgres/init/01-roles.sh` creates both roles on the first start of an empty
volume (it is idempotent: on an existing volume run it by hand with `E9X_OWNER_PASSWORD` / `E9X_APP_PASSWORD` / `E9X_WORKER_PASSWORD` / `E9X_GRADER_PASSWORD` to rotate).
`application.yml` has no default for `E9X_DB_PASSWORD` / `E9X_FLYWAY_PASSWORD`; the app refuses to start without them.
Identity (P1.4) adds settings that also have **no default and stop the app from starting when missing**: `E9X_JWT_SECRET` (access-token signing key, at least 32 bytes: `openssl rand -hex 32`), `E9X_PUBLIC_BASE_URL` (the compose file derives it from `E9X_DOMAIN`; emailed links and the Google redirect URI are built from it, never from a request) and `E9X_SMTP_HOST` (+ `E9X_SMTP_PORT`, `E9X_SMTP_USER`, `E9X_SMTP_PASSWORD`, `E9X_MAIL_FROM`; real SMTP usually also needs `SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true` and `..._STARTTLS_ENABLE=true`). Access tokens carry `credentials_version`, compared with the database on every authenticated request, so a password reset or a Google link ends them at once. Google sign-in is optional: set `E9X_GOOGLE_CLIENT_ID` and `E9X_GOOGLE_CLIENT_SECRET` (redirect URI `https://<domain>/api/auth/oauth2/callback/google`); without them the button is hidden and the route answers 404.
`E9X_AUTH_TRUSTED_PROXIES` lists the CIDRs of the reverse proxy whose `X-Forwarded-For` the login rate limit believes (the compose file trusts the private Docker ranges, where only Caddy can reach the app); empty means the header is ignored.
Background jobs (`platform.jobs`, spec §5.3) run over a separate small pool as `e9x_worker_login` (member of `e9x_worker`, no BYPASSRLS,
grants on the `jobs` table only; the pool is not a `DataSource` bean and is unreachable from HTTP). `E9X_WORKER_DB_PASSWORD` has no default
in `application.yml`; an instance with `app.worker.enabled=true` refuses to start without it (`false` = no polling, no worker pool).
On an existing database volume run `01-roles.sh` by hand once with `E9X_WORKER_PASSWORD` set before upgrading to this version.
Automatic scoring (`grading.auto`, P4.1) reads answer keys and writes scores over a third small pool as `e9x_grader_login` (member of `e9x_grader`,
no BYPASSRLS, not a member of `e9x_app` or `e9x_worker`; the pool is not a `DataSource` bean). `E9X_GRADER_DB_PASSWORD` (+ `E9X_GRADER_DB_USER`, `E9X_GRADER_DB_URL`)
has no default in `application.yml`: the app refuses to start without it. **An existing development volume must run `01-roles.sh` by hand once**, with
`E9X_OWNER_PASSWORD`, `E9X_APP_PASSWORD`, `E9X_WORKER_PASSWORD` and the new `E9X_GRADER_PASSWORD` set, to create the login (the script is idempotent):
`docker compose exec -e E9X_OWNER_PASSWORD=... -e E9X_APP_PASSWORD=... -e E9X_WORKER_PASSWORD=... -e E9X_GRADER_PASSWORD=... postgres bash /docker-entrypoint-initdb.d/01-roles.sh`.
Every transaction sets `app.user_id` / `app.org_id` / `app.e9x_staff` / `app.org_admin` with `set_config(..., true)` from the bound
`CurrentContextHolder` (`org.api`); with no context RLS returns no rows. `/v3/api-docs` is off unless `E9X_OPENAPI_ENABLED=true`.

## First SYS_ADMIN, organisations, invitations (P1.5)
There is **no default administrator** in any migration or Compose file, and no HTTP way to become one. Operations seed the first
SYS_ADMIN with the owner credentials, after that person registered and verified their email through the normal screens:
```bash
./scripts/grant-sys-admin.sh person@example.com      # runs scripts/grant-sys-admin.sql as e9x_owner inside the Compose postgres
                                                      # prints the Docker context and database first; refuses DOCKER_HOST or a
                                                      # context other than default/desktop-linux unless --allow-other-docker is passed
```
The script refuses an unknown or unverified address. From then on that SYS_ADMIN signs in, creates organisations (`/admin/organizations`),
invites English9x staff (`/admin/staff`) and the first ORG_ADMIN of each organisation by email; every later role change is made in
the screens (`/org/members`, `/admin/organizations/<id>`). Invitation links are `<E9X_PUBLIC_BASE_URL>/accept-invitation?token=...`
(single use, hashed in the database, valid `e9x.org.invitation-ttl` = 7 days; at most `e9x.org.invitation-hourly-limit` = 50 per person per hour).
The accepting account must be signed in with the invited address, verified; a different account is told so and the link stays valid.
A request names its organisation with `X-Org-Context: <uuid>` (absent = "Cá nhân"); a non-member, an unknown or a malformed value gets the same 403.
`join_codes` exists with its policies and a redeem function (`org_join_code_redeem`, verified accounts only); the endpoint and screens are P6.1 (F44).

## Billing: plans, orders, entitlements, periodic jobs (P5.1)

- `GET /api/plans` (on sale), `GET/POST/PUT /api/admin/plans` (SYS_ADMIN, audited), `POST /api/orders {planId, courseIds}` (verified email only; published English9x courses, at most the plan's `maxCourses`; price and length locked on the order; 6-character code, unique by index, retried on a collision), `GET /api/orders[/{code}]` (your own only), `GET /api/me/entitlements`. The QR fields of the order answer are `null` until P5.2.
- The access gate is `billing.api.Entitlements#activeFor` (new lessons/attempts) and `#canContinueAttempt` (an attempt begun while entitled may be finished after expiry). It reads under the caller's RLS: bind the person first.
- Periodic jobs: declare a `RecurringJob(type, every)` bean and a `@JobHandler`; `platform.jobs.RecurringJobScheduler` queues one tick per time bucket (`JobQueue#enqueueOnce`, unique `(type, dedupe_key)`), from any instance. Billing runs `expire_orders`, `expire_entitlements` (PLAN_EXPIRED) and `plan_expiry_reminder` (PLAN_EXPIRING) every `e9x.billing.job-interval`; finished jobs are deleted after `e9x.jobs.retention` by `purge_finished_jobs`.
- What the system changes is audited with the actor kind `SYSTEM` (`audit.api.SystemAuditLog`, inside the worker transaction). The worker has no table access to billing: only the definer functions `billing_expire_orders` and `billing_entitlements_due`. A new system action is added to the list in `audit_log_record_system` by a migration.

## Questions and question groups (P2.3, F09, F18)

- A question is a header plus immutable **versions** (`question_versions`: `content` is what the learner sees, `answer_key` and `explanation` are the solution side). Editing a PUBLISHED question makes a new DRAFT version; one open version per question. Groups (`question_group_versions` + the ordered members in `question_group_items`) are the shared stimulus of several questions, and depend on their member versions in the review workflow.
- **The answer key never reaches a learner**: the version tables are readable only by the AUTHOR or REVIEWER of the exam in the version's own context (row-level security); a learner, a teacher, another exam's author and another organisation see no row. The exam room and the lessons read the content side through `content.question.api` (`QuestionVersions#examView`, `QuestionGroupVersions#examView`, SECURITY DEFINER functions behind them), whose DTOs have no answer-side field (`QuestionExamViewTest`).
- Only the author of an open draft edits and submits it (no co-editing: the review's self-approval check compares with one person). `POST/PUT/GET /api/cms/questions`, `/api/cms/question-groups`, `/api/cms/question-types` (the schemas the editor's form is built from). A 422 lists `errors[]` by JSON path (`content.options[2].key`).

## Tests (P2.6, F13)

- A test is a header (`tests`: owner, exam, variant AC/GT) plus immutable **versions** (`test_versions`), each with ordered **parts** (`test_parts`: a TOEIC part or an IELTS skill, with its time limit) that list **group versions** (`test_part_groups`). Same lifecycle and roles as a question group; the group versions are the test's dependencies in the review (it cannot be approved while one is not PUBLISHED); the parts have their own guards (nothing changes unless the version is DRAFT / CHANGES_REQUESTED). `POST /api/cms/tests`, `PUT /api/cms/tests/{id}/structure`, `GET`, `/versions`, `/submit`.
- The structure is checked against `exam_sections` (TOEIC 6/25/39/30/30/16/54, IELTS 40/40/2/3): a count that differs is a warning in the answer; a skill with no question blocks `submit` (422 `test-skill-missing`).
- `TestVersions#forExamRoom(versionId)` is the learner's side: parts, groups and questions built only from the question module's exam views (content and points: no answer key, transcript, sample answer, notes or explanation). It serves PUBLISHED and ARCHIVED versions, so an attempt keeps its version.
- TEST scope of score tables and grading policies (an override keyed by the test, kept by every version of it) is enabled by V202611120002: foreign key to `tests`, the row's owner is the test's owner, written only by the administrator of that owner, the grading mode frozen once the test is published.

## Audit log (P1.9)
Who did what, when and in which context (`/admin/audit-log`, SYS_ADMIN only; there is no organisation-level log). The table is append-only for
everyone, the table owner included (a trigger refuses UPDATE, DELETE and TRUNCATE); a record is written in the same transaction as the action
it records, so a rolled-back action leaves nothing and an action whose record cannot be written fails. Modules call
`audit.api.AuditLog#record(action, targetType, targetId, detail)`; the actor and context come from the session, never from the caller.
The first SYS_ADMIN grant by the script above is in the log too (`sys-admin.grant`, actor kind OPERATOR).
The log names an invitation by id and never keeps the invited address, because an append-only table could not erase it: the screen reads the address from the invitation while that exists.

## Notifications (P1.8)
In-app (always on), email and Telegram, per event and channel (`/notifications`, `/notifications/preferences`). Email goes through the same SMTP
settings as account mail (`E9X_SMTP_*`). Telegram is off until the operator creates a bot with @BotFather and sets `E9X_TELEGRAM_BOT_TOKEN`,
`E9X_TELEGRAM_BOT_USERNAME` and a random `E9X_TELEGRAM_WEBHOOK_SECRET` (1-256 characters of `A-Za-z0-9_-`), then registers the webhook once:
`curl -X POST https://api.telegram.org/bot<TOKEN>/setWebhook -d url=https://<domain>/api/telegram/webhook -d secret_token=<SECRET>`.
Delivery runs as the job `send_notification` (retry delays `e9x.jobs.send_notification.retry-delays`, default 30s,2m,10m); a failed
send never removes the in-app notification. Security mail (verify email, password reset, "already registered") is separate and ignores the preferences.
An unverified account can change no preference and link no chat (403 `email-not-verified`, the screen says why). A password reset or a Google sign-in that links an account removes the chat and any unused link token, and a sign-in that takes over an unverified account also resets the preferences: all of that may have been chosen by whoever registered the address first.

## Fakes
- Fake Gemini: `POST /v1beta/models/{model}:generateContent`; choose the response with `POST /__scenario {"scenario":"ok|error500|badSchema"}`; inspect calls at `GET /__requests`.
- Fake Telegram: `POST /bot{token}/sendMessage`; read what was sent with `GET /__messages?chat_id=`.
- Fake OIDC (a fake "Google"): a real OpenID Connect provider with an account chooser at `/authorize`, `/token` and `/jwks`, set up by `FAKE_OIDC_ISSUER`, `FAKE_OIDC_CLIENT_ID`, `FAKE_OIDC_CLIENT_SECRET`, `FAKE_OIDC_REDIRECT_URI`.

Tests: `node --test 'infra/fakes/**/*.test.mjs'`.

## Frontend development
```bash
pnpm -C frontend install && pnpm -C frontend dev   # http://localhost:5173, proxies /api and /actuator to :8080
```

## Branching
Integration branch is `release/v1`; never merge to `main` before `./scripts/verify.sh` is green and E2E F01-F58 pass.
