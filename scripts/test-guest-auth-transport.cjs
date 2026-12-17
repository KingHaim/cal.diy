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
    const {port,token,version,scheme="http"}=JSON.parse(value);
    assert.ok(scheme === "https" || scheme === "http");
    if (process.env.BOOKING_CONSENT_REQUIRE_TLS === "1") assert.equal(scheme, "https");
    const {outputText}=ts.transpileModule(fs.readFileSync(source,"utf8"),{
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
    });
    const m={exports:{}};
    new Function("require","module","exports",outputText)(require,m,m.exports);
    const submit=m.exports.submitGuestConsentPdf;
    const pdf=Buffer.from("%PDF-1.4\nSynthetic consent bytes, process test only.\n%%EOF");
    const input={draftRef:"non-real-draft-78291",pdf,version};
    process.env.NODE_ENV=scheme === "https" ? "production" : "test";
    process.env.CONSENT_GUEST_INTAKE_TOKEN=token;
    process.env.CONSENT_GUEST_INTAKE_ORIGIN=scheme+"://127.0.0.1:"+port;
    delete process.env.CONSENT_GUEST_INTAKE_ENABLED;
    await assert.rejects(submit(input),/disabled/);
    process.env.CONSENT_GUEST_INTAKE_ENABLED="1";
    process.env.CONSENT_GUEST_INTAKE_TOKEN="b".repeat(43);
    await assert.rejects(submit(input),/unavailable/);
    process.env.CONSENT_GUEST_INTAKE_TOKEN=token;
    await assert.rejects(submit({...input,version:"wrong"}),/unavailable/);
    await require("./consent-native-booking-fixture.cjs").archiveAndTestNativeBooking(input, submit);
    if (scheme === "https") {
      process.env.CONSENT_GUEST_INTAKE_ORIGIN="http://127.0.0.1:"+port;
      await assert.rejects(submit(input),/Invalid guest intake configuration/);
      process.env.CONSENT_GUEST_INTAKE_ORIGIN="https://127.0.0.1:"+port;
    }
    assert.equal(await submit(input),"pending");
    assert.equal(await submit(input),"pending");
    await assert.rejects(submit({...input,pdf:Buffer.concat([pdf,Buffer.from("altered")])}),/unavailable/);
    console.log("Booking adapter reached the authenticated Physio guest inbox over "+scheme+"; identical retries were accepted and altered evidence was rejected.");
  } finally {clearTimeout(timeout);read.close();proc.kill();}
})().catch(err=>{console.error(err);process.exitCode=1;});
