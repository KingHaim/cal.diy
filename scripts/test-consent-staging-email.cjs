const assert = require("node:assert/strict");
const fs = require("node:fs");
const path=require("node:path");
const ts = require("typescript");
const p = process.argv[2] || path.resolve(__dirname,"../packages/features/bookings/lib/service/consentVerificationDelivery.server.ts");
const input = fs.readFileSync(p,"utf8");
const {outputText,diagnostics}=ts.transpileModule(input,{fileName:p,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
assert.deepEqual(diagnostics,[]);
let calls=[], result, fault, closes=0;
const smtpConfig={transport:{host:"fixture.invalid"},from:"sender@example.invalid"};
const m={exports:{}};
new Function("require","module","exports",outputText)((id)=>{
  if(id==="@calcom/lib/serverConfig") return {serverConfig:smtpConfig};
  if(id==="nodemailer") return {createTransport(config){
    assert.equal(config,smtpConfig.transport);
    return { async sendMail(mail){calls.push(mail);if(fault)throw fault;return result;},close(){closes++;} };
  }};
  throw Error("Unexpected module: "+id);
},m,m.exports);
const {deliverConsentVerificationInStaging:send}=m.exports;
(async()=>{
  process.env.CONSENT_STAGING_MAILBOX="controlled@example.invalid";
  delete process.env.CONSENT_STAGING_DELIVERY;
  const message={recipient:"controlled@example.invalid",draftCode:"103204",language:"es",patient:"PII",appointment:"PII",signature:"PII"};
  await assert.rejects(send(message),/unavailable/);
  process.env.CONSENT_STAGING_DELIVERY="allowlisted-test";
  await assert.rejects(send({...message,recipient:"other@example.invalid"}),/unavailable/);
  await assert.rejects(send({...message,draftCode:"1234"}),/Invalid/);
  assert.equal(calls.length,0);
  result={accepted:[],rejected:[message.recipient]};
  await assert.rejects(send(message),/failed/);
  fault=new Error("SMTP returned PII");
  await assert.rejects(send(message),e=>e.message==="Consent test delivery failed");
  fault=null;
  result={accepted:[message.recipient],rejected:[]};
  for(const language of ["es","fr","en"]){
    await send({...message,language});
    const {from,to,subject,text}=calls.at(-1);
    assert.equal(from,smtpConfig.from);assert.equal(to,message.recipient);
    assert.match(text,/103204/);assert.doesNotMatch(subject+text,/PII/);
    assert.deepEqual(Object.keys(calls.at(-1)).sort(),["from","subject","text","to"]);
  }
  assert.equal(closes,5);
  console.log("staging-only whitelist, three locales, SMTP rejection and no clinical payload verified");
})().catch(err=>{console.error(err);process.exitCode=1;});
