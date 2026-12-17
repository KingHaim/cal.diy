// Isolated regression test: install typescript, nodemailer@7.0.12 and smtp-server@3.17.1 in a disposable npm prefix.
// Point NODE_PATH to that prefix's node_modules. This test assumes Node's loopback networking is allowed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { SMTPServer } = require("smtp-server");
const nodemailer = require("nodemailer");
const source = process.argv[2] || path.resolve(__dirname, "../packages/features/bookings/lib/service/consentVerificationDelivery.server.ts");
const { outputText } = ts.transpileModule(fs.readFileSync(source, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
});
const inbox = [];
let refuse = false;
const smtp = new SMTPServer({
  disabledCommands: ["STARTTLS", "AUTH"],
  authOptional: true,
  onRcptTo(addr, session, done) { done(refuse ? Object.assign(new Error("Fixture rejection"),{responseCode:550}) : null); },
  onData(stream, session, done) {
    const chunks = [];
    stream.on("data", c => chunks.push(c));
    stream.on("error", done);
    stream.on("end", () => {
      inbox.push({to: session.envelope.rcptTo.map(x => x.address), raw: Buffer.concat(chunks).toString("utf8")});
      done();
    });
  }
});
(async () => {
  try {
    await new Promise((ok, no) => { smtp.once("error", no); smtp.listen(0, "127.0.0.1", ok); });
    const smtpConfig = { transport: {host: "127.0.0.1", port: smtp.server.address().port, ignoreTLS: true}, from: "sender@example.invalid" };
    const m = {exports:{}};
    new Function("require","module","exports",outputText)(id => {
      if (id === "nodemailer") return nodemailer;
      if (id === "@calcom/lib/serverConfig") return {serverConfig: smtpConfig};
      throw new Error("Unexpected module: " + id);
    }, m, m.exports);
    const send = m.exports.deliverConsentVerificationInStaging;
    const recipient = "controlled@example.invalid";
    process.env.CONSENT_STAGING_DELIVERY = "allowlisted-test";
    process.env.CONSENT_STAGING_MAILBOX = recipient;
    const fixture = {recipient, draftCode:"104286", patient:"PRIVATE FIXTURE", signature:"PRIVATE FIXTURE"};
    await assert.rejects(send({...fixture, recipient:"other@example.invalid", language:"es"}), /unavailable/);
    assert.equal(inbox.length, 0);
    for (const language of ["es", "fr", "en"]) {
      await send({...fixture, language});
      assert.deepEqual(inbox.at(-1).to, [recipient]);
      assert.match(inbox.at(-1).raw, /104286/);
      assert.doesNotMatch(inbox.at(-1).raw, /PRIVATE FIXTURE|attachment/);
    }
    refuse = true;
    await assert.rejects(send({...fixture, language:"es"}), {message:"Consent test delivery failed"});
    assert.equal(inbox.length, 3);
    console.log("Three localized messages delivered by Nodemailer to a local SMTP inbox; wrong recipient and SMTP rejection are blocked.");
  } finally { smtp.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
