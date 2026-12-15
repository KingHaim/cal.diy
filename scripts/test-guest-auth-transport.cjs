// Run from a disposable workspace with TypeScript and the Physio App test dependencies.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawn} = require("node:child_process");
const {createInterface} = require("node:readline");
const ts = require("typescript");
const source = process.env.BOOKING_GUEST_ADAPTER || path.resolve(__dirname,
  "../packages/features/bookings/lib/service/guestConsentIntake.server.ts");
const driver = process.env.PHYSIO_GUEST_DRIVER;
assert.ok(driver, "Set PHYSIO_GUEST_DRIVER to Physio App prototypes/run_guest_consent_intake.py");

(async () => {
  const proc=spawn("python",[driver],{stdio:["ignore","pipe","inherit"]});
  const read=createInterface({input:proc.stdout});
  const timeout=setTimeout(()=>proc.kill(),12000);
  try {
    const {value}=await read[Symbol.asyncIterator]().next();
    const {port,token,version}=JSON.parse(value);
    const {outputText}=ts.transpileModule(fs.readFileSync(source,"utf8"),{
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
    });
    const m={exports:{}};
    new Function("require","module","exports",outputText)(require,m,m.exports);
    const submit=m.exports.submitGuestConsentPdf;
    const pdf=Buffer.from("%PDF-1.4\nSynthetic consent bytes, process test only.\n%%EOF");
    const input={draftRef:"non-real-draft-78291",pdf,version};
    process.env.NODE_ENV="test";
    process.env.CONSENT_GUEST_INTAKE_TOKEN=token;
    process.env.CONSENT_GUEST_INTAKE_ORIGIN="http://127.0.0.1:"+port;
    delete process.env.CONSENT_GUEST_INTAKE_ENABLED;
    await assert.rejects(submit(input),/disabled/);
    process.env.CONSENT_GUEST_INTAKE_ENABLED="1";
    process.env.CONSENT_GUEST_INTAKE_TOKEN="b".repeat(43);
    await assert.rejects(submit(input),/unavailable/);
    process.env.CONSENT_GUEST_INTAKE_TOKEN=token;
    await assert.rejects(submit({...input,version:"wrong"}),/unavailable/);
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
    let createCalls = 0;
    const substitute = {
      "@calcom/features/auth/lib/getServerSession": { getServerSession: async () => null },
      "@calcom/features/bookings/di/RegularBookingService.container": {
        getRegularBookingService: () => ({createBooking: async () => ({id: ++createCalls})}),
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
      "@calcom/prisma": { prisma: {} },
      "@calcom/prisma/enums": { CreationSource: {WEBAPP: "WEBAPP"} },
      "../../../modules/bookings/lib/consentFixtureDecision": consent,
    };
    const handle = load(path.join(root, "apps/web/pages/api/book/event.ts"),
      (file) => Object.hasOwn(substitute, file) ? substitute[file] : require(file)).default;
    const config = {nodeEnv:"test", enabled:"1", eventTypeId:"101", secret:"c".repeat(43)};
    Object.assign(process.env, {
      FIRST_VISIT_CONSENT_FIXTURE: config.enabled,
      FIRST_VISIT_CONSENT_FIXTURE_EVENT_TYPE_ID: config.eventTypeId,
      FIRST_VISIT_CONSENT_FIXTURE_RECEIPT_KEY: config.secret,
    });
    const body = {eventTypeId:101, responses:{email:"consent-fixture@example.invalid"},
      start:"2030-01-01T10:00:00Z", end:"2030-01-01T11:00:00Z"};
    const post = (value, ticket) => handle({body:value, headers:{"x-first-visit-consent-fixture":ticket}});
    await assert.rejects(post(body), /first_visit_signature_required/);
    const receipt = await consent.archiveFixtureAndAuthorizeBooking(config, body, input, submit);
    await assert.rejects(post({...body,end:"2030-01-01T12:00:00Z"}, receipt), /first_visit_signature_required/);
    assert.equal(createCalls, 0);
    assert.deepEqual(await post(body, receipt), {id: 1});
    console.log("The native Booking handler invoked booking creation only after the clinical intake acknowledged the PDF.");
    assert.equal(await submit(input),"pending");
    assert.equal(await submit(input),"pending");
    await assert.rejects(submit({...input,pdf:Buffer.concat([pdf,Buffer.from("altered")])}),/unavailable/);
    console.log("Booking adapter reached the authenticated Physio guest inbox; identical retries were accepted and altered evidence was rejected.");
  } finally {clearTimeout(timeout);read.close();proc.kill();}
})().catch(err=>{console.error(err);process.exitCode=1;});
