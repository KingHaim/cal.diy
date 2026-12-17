import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { verifyPhysioConsentConnection } from "./verify-physio-consent-connection.mjs";

const token = "synthetic-only-" + "0".repeat(50);
const base = {BOOKING_CONSENT_CONNECTION_MODE:"probe", BOOKING_CONSENT_SERVICE_TOKEN:token,
  BOOKING_CONSENT_PHYSIO_ORIGIN:"https://app.haimphysio.com"};

test("no network for disabled mode, unsafe destinations or short secrets", async () => {
  let calls = 0;
  let send = async () => { calls++; };
  for (const settings of [
    {BOOKING_CONSENT_CONNECTION_MODE:"off"},
    {BOOKING_CONSENT_PHYSIO_ORIGIN:"https://not-physio.example.invalid"},
    {BOOKING_CONSENT_PHYSIO_ORIGIN:"https://app.haimphysio.com/patients"},
    {BOOKING_CONSENT_PHYSIO_ORIGIN:"http://app.haimphysio.com"},
    {BOOKING_CONSENT_SERVICE_TOKEN:"short"},
  ]) await assert.rejects(verifyPhysioConsentConnection({...base, ...settings},send));
  assert.equal(calls,0);
});

test("loopback wire includes only a header and rejects redirects or enabled intake", async (t) => {
  let state = "off", redirected = 0, requests = [];
  const server = createServer((req,res) => {
    requests.push([req.method,req.url,req.headers.authorization,req.headers["content-length"]]);
    if(req.url === "/redirected") redirected++;
    if(state === "redirect") {res.writeHead(302,{Location:"/redirected"}); res.end(); return;}
    res.writeHead(200,{"Content-Type":"application/json"});
    res.end(JSON.stringify({connection:"verified",clinical_intake:state}));
  }).listen(0,"127.0.0.1");
  await once(server,"listening");
  t.after(() => { server.closeAllConnections(); return new Promise(resolve=>server.close(resolve)); });
  const env = {...base,NODE_ENV:"test",BOOKING_CONSENT_PHYSIO_ORIGIN:"http://127.0.0.1:"+server.address().port};
  assert.deepEqual(await verifyPhysioConsentConnection(env),{connection:"verified",clinical_intake:"off"});
  assert.deepEqual(requests[0],["GET","/internal/booking-consent/ready","Bearer "+token,undefined]);
  state="redirect";
  await assert.rejects(verifyPhysioConsentConnection(env));
  assert.equal(redirected,0);
  state="active";
  await assert.rejects(verifyPhysioConsentConnection(env));
});
