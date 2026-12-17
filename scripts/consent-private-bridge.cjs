"use strict";
// This bridge is a disposable localhost test harness, not a Cal route or deployable service.
const { createServer } = require("node:http");
const { randomBytes, timingSafeEqual } = require("node:crypto");

async function createPrivateConsentBridge({ archivePort, version, requestCode, archiveInClinicalInbox }) {
  if (!Number.isInteger(archivePort) || archivePort < 1 || archivePort > 65535 ||
      typeof version !== "string" || !/^fixture-[a-z0-9-]+$/.test(version) ||
      typeof requestCode !== "function" || (archiveInClinicalInbox !== undefined && typeof archiveInClinicalInbox !== "function")) throw new Error("Missing isolated fixture configuration");
  const secret = randomBytes(32).toString("base64url");
  let ticket, signerSession, busy = false;
  const archive = async (action, body, session) => {
    const response = await fetch("http://127.0.0.1:" + archivePort + "/fixture/fake-visit/" + action, {
      method:"POST", headers:{"Content-Type":"application/json", ...(session ? {Authorization:"Bearer "+session}: {})},
      body:body ? JSON.stringify(body) : undefined, redirect:"error", signal:AbortSignal.timeout(2500),
    });
    if (!response.ok) throw new Error("Fixture archive did not accept action");
    return response.json();
  };
  const server = createServer({requestTimeout:3000,headersTimeout:3000,maxHeaderSize:4096}, async (req, res) => {
    const reply = (status, data) => {
      res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
      res.end(JSON.stringify(data));
    };
    const auth = Buffer.from(req.headers.authorization || "");
    const expected = Buffer.from("Bearer "+secret);
    const route = req.url;
    if (auth.length !== expected.length || !timingSafeEqual(auth,expected)) return reply(401,{error:"not authorized"});
    if (req.method !== "POST" || !["/request-code","/verify-code","/archive-and-confirm"].includes(route)) {
      return reply(404,{error:"not available"});
    }
    const size = Number(req.headers["content-length"]);
    if (req.headers["content-type"] !== "application/json" || !Number.isInteger(size) || size < 2 || size > 12000) {
      return reply(400,{error:"invalid request"});
    }
    if (busy) return reply(409,{error:"action in progress"});
    busy = true;
    try {
      const chunks = [];
      let actual = 0;
      for await (const chunk of req) {
        actual += chunk.length;
        if (actual > size) throw new Error("Request too large");
        chunks.push(chunk);
      }
      if (actual !== size) throw new Error("Invalid request length");
      const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid request");
      const keys = Object.keys(data).sort().join(",");
      if (route === "/request-code" && !keys && !signerSession) {
        const issued = await requestCode();
        if (typeof issued !== "string" || !/^[A-Za-z0-9_-]{32}$/.test(issued)) throw new Error("Missing ticket");
        ticket=issued;
        return reply(200,{sent:true});
      }
      if (route === "/verify-code" && keys === "code" && /^[0-9]{6}$/.test(data.code) &&
          typeof data.code === "string" && ticket && !signerSession) {
        const result = await archive("verify",{ticket,code:data.code});
        if (typeof result.session !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(result.session)) throw new Error("Missing session");
        signerSession=result.session; ticket=undefined;
        return reply(200,{verified:true});
      }
      if (route === "/archive-and-confirm" && keys === "accepted,ink,language" && signerSession &&
          data.accepted===true && ["es","fr","en"].includes(data.language) && Array.isArray(data.ink)) {
        const saved=await archive("consent",{accepted:true,ink:data.ink,language:data.language,version},signerSession);
        if (saved.archived!==true) throw new Error("Missing archive evidence");
        if (archiveInClinicalInbox) await archiveInClinicalInbox();
        const booked=await archive("confirm",{version},signerSession);
        if (typeof booked.reservation!=="string" || !/^[0-9a-f]{32}$/.test(booked.reservation)) throw new Error("Missing fixture booking");
        return reply(200,{reservation:booked.reservation});
      }
      return reply(409,{error:"consent step incomplete"});
    } catch { return reply(409,{error:"consent step unavailable"}); }
    finally { busy = false; }
  });
  await new Promise((ok,no)=>{server.once("error",no);server.listen(0,"127.0.0.1",ok);});
  return { origin:"http://127.0.0.1:"+server.address().port, secret, close:()=>server.close() };
}
module.exports={ createPrivateConsentBridge };
