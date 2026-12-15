// Runs the native handler and row builder with synthetic dependencies and optional isolated PostgreSQL.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

async function archiveAndTestNativeBooking(input, submit) {
  const priorEnv = {...process.env};
    const load = (file, req = require) => {
      const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
          esModuleInterop: true },
      });
      const mod = {exports:{}};
      new Function("require","module","exports",compiled.outputText)(req, mod, mod.exports);
      return mod.exports;
    };
    const root = path.resolve(__dirname, "..");
    const consent = load(path.join(root, "apps/web/modules/bookings/lib/consentFixtureDecision.ts"));
    class EmptyRepository {}
    class HttpError extends Error {
      constructor(data) { super(data.message); this.statusCode = data.statusCode; }
    }
    const usePostgres = process.env.CONSENT_FIXTURE_POSTGRES === "1";
    const memory = new Map();
    const table = "synthetic_consent_" + require("node:crypto").randomBytes(8).toString("hex");
    let pool;
    if (usePostgres) {
      // Fixed throwaway local database; cannot be pointed at deployed infrastructure.
      const {Pool} = require("pg");
      pool = new Pool({host:"127.0.0.1", port:5547, user:"booking_fixture",
        password:"only-for-ci-fixture", database:"booking_fixture", max:4});
    }
    const cols = '"id", "uid", "eventTypeId", "startTime", "endTime", "status"';
    const prisma = {
      booking: {findUnique: async ({where}) => {
        if (!pool) return memory.get(where.idempotencyKey) ?? null;
        return (await pool.query(`SELECT ${cols} FROM ${table} WHERE "idempotencyKey"=$1`,
          [where.idempotencyKey])).rows[0] ?? null;
      }},
      $transaction: async (run) => run({booking:{create: async ({data}) => {
        const payload = {
          uid:data.uid, eventTypeId:data.eventType.connect.id, startTime:data.startTime,
          endTime:data.endTime, status:data.status,
        };
        assert.match(data.idempotencyKey,/^consent-fixture:[0-9a-f]{64}$/);
        if (!pool) {
          if (memory.has(data.idempotencyKey)) throw new Error("unique");
          const row = {...payload, id:memory.size+1};
          memory.set(data.idempotencyKey,row);
          return row;
        }
        return (await pool.query(`INSERT INTO ${table} ("uid","eventTypeId","startTime","endTime","status","idempotencyKey") VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${cols}`,
          [...Object.values(payload),data.idempotencyKey])).rows[0];
      }}}),
    };
    const persist = load(path.join(root, "packages/features/bookings/lib/handleNewBooking/createBooking.ts"),
      (file) => ({
        "@calcom/dayjs": {utc:(value) => ({toDate:()=>new Date(value)})},
        "@calcom/lib/isPrismaObj": {isPrismaObjOrUndefined:()=>undefined},
        "@calcom/lib/sentryWrapper": {withReporting:(fn)=>fn},
        "@calcom/prisma": prisma,
        "@calcom/prisma/client": {Prisma:{JsonNull:null}},
        "@calcom/prisma/enums": {BookingStatus:{ACCEPTED:"ACCEPTED", PENDING:"PENDING"}},
      }[file] ?? require(file))).createBooking;
    let createCalls = 0;
    const substitute = {
      "@calcom/features/auth/lib/getServerSession": { getServerSession: async () => null },
      "@calcom/features/bookings/di/RegularBookingService.container": {
        getRegularBookingService: () => ({createBooking: async ({bookingData, bookingMeta}) => persist({
          uid:"synthetic-" + (++createCalls),
          fixtureBookingKey:bookingMeta.fixtureBookingKey,
          eventType:{id:bookingData.eventTypeId, organizerUser:{id:1}, isConfirmedByDefault:true, paymentAppData:{}},
          reqBody:{},
          evt:{startTime:bookingData.start, endTime:bookingData.end, attendees:[],
            organizer:{email:"organizer@example.invalid"}, title:"Consent fixture"},
          input:{responses:null},
          originalRescheduledBooking:null,
        })}),
      },
      "@calcom/features/bot-detection": { BotDetectionService: class {
        async checkBotDetection() {}
      } },
      "@calcom/features/eventtypes/repositories/eventTypeRepository": { EventTypeRepository: EmptyRepository },
      "@calcom/features/flags/features.repository": { FeaturesRepository: EmptyRepository },
      "@calcom/lib/checkRateLimitAndThrowError": { checkRateLimitAndThrowError: async () => {} },
      "@calcom/lib/getIP": () => "127.0.0.1",
      "@calcom/lib/http-error": { HttpError },
      "@calcom/lib/server/checkCfTurnstileToken": { checkCfTurnstileToken: async () => {} },
      "@calcom/lib/server/defaultResponder": { defaultResponder: (handler) => handler },
      "@calcom/lib/server/PiiHasher": { piiHasher: {hash: () => "fake"} },
      "@calcom/prisma": { prisma },
      "@calcom/prisma/enums": { CreationSource: {WEBAPP: "WEBAPP"} },
      "../../../modules/bookings/lib/consentFixtureDecision": consent,
    };
    const handle = load(path.join(root, "apps/web/pages/api/book/event.ts"),
      (file) => Object.hasOwn(substitute, file) ? substitute[file] : require(file)).default;
    const config = {nodeEnv:"test", enabled:"1", eventTypeId:"101", secret:"c".repeat(43)};
    Object.assign(process.env, {
      NODE_ENV:"test",
      FIRST_VISIT_CONSENT_FIXTURE: config.enabled,
      FIRST_VISIT_CONSENT_FIXTURE_EVENT_TYPE_ID: config.eventTypeId,
      FIRST_VISIT_CONSENT_FIXTURE_RECEIPT_KEY: config.secret,
    });
    const body = {eventTypeId:101, responses:{email:"consent-fixture@example.invalid"},
      start:"2030-01-01T10:00:00Z", end:"2030-01-01T11:00:00Z"};
    const post = (value, ticket) => handle({body:value, headers:{"x-first-visit-consent-fixture":ticket}});
    try {
      await assert.rejects(post(body), /first_visit_signature_required/);
      const receipt = await consent.archiveFixtureAndAuthorizeBooking(config, body, input, submit);
      await assert.rejects(post({...body,end:"2030-01-01T12:00:00Z"}, receipt), /first_visit_signature_required/);
      assert.equal(createCalls, 0);
      if (pool) await pool.query(`CREATE TABLE ${table} ("id" SERIAL PRIMARY KEY, "uid" TEXT NOT NULL, "eventTypeId" INT NOT NULL,
        "startTime" TIMESTAMPTZ NOT NULL, "endTime" TIMESTAMPTZ NOT NULL, "status" TEXT NOT NULL, "idempotencyKey" TEXT UNIQUE NOT NULL)`);
      const [first, concurrent] = await Promise.all([post(body, receipt), post(body, receipt)]);
      assert.equal(first.id, concurrent.id);
      assert.equal(first.uid, concurrent.uid);
      assert.equal((await post(body, receipt)).id, first.id);
      const count = pool ? Number((await pool.query(`SELECT count(*) FROM ${table}`)).rows[0].count) : memory.size;
      assert.equal(count, 1);
      console.log("The native Booking handler returned one stored booking for concurrent and sequential retries " +
        (pool ? "against isolated PostgreSQL." : "against an in-memory adapter."));
      return first;
    } finally {
      for (const key of ["NODE_ENV", "FIRST_VISIT_CONSENT_FIXTURE", "FIRST_VISIT_CONSENT_FIXTURE_EVENT_TYPE_ID",
        "FIRST_VISIT_CONSENT_FIXTURE_RECEIPT_KEY"]) {
        if (priorEnv[key] === undefined) delete process.env[key];
        else process.env[key] = priorEnv[key];
      }
      if (pool) { try { await pool.query(`DROP TABLE IF EXISTS ${table}`); } finally { await pool.end(); } }
    }
}

module.exports={ archiveAndTestNativeBooking };
