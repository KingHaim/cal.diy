"use strict";
// Browser runner only: no real SMTP, records, or appointments are used by this stub.
const { createServer } = require("node:http");
const { randomInt, randomBytes } = require("node:crypto");
const { writeFileSync } = require("node:fs");
const path = require("node:path");

const port = Number(process.env.CONSENT_PREVIEW_BRIDGE_PORT);
const secret = process.env.CONSENT_PREVIEW_BRIDGE_SECRET || "";
const mailbox = process.env.CONSENT_SMOKE_MAILBOX || "";
if (process.env.CONSENT_PRIVATE_BROWSER_SMOKE !== "1" || port !== 8129 ||
  !/^[A-Za-z0-9_-]{43}$/.test(secret) || !path.isAbsolute(mailbox)) {
  throw new Error("Missing isolated browser setup");
}
let code;
let verified = false;
let reservation;
let failOnce = true;
let expiry = 0;
const server = createServer({ requestTimeout:5000, headersTimeout:4000 }, async (req, res) => {
  const reply=(status,data)=>{
    res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});
    res.end(JSON.stringify(data));
  };
  if (req.method === "GET" && req.url === "/ready") return reply(200,{ready:true});
  if (req.headers.authorization !== "Bearer " + secret || req.method !== "POST") return reply(401,{});
  try {
    let source = "";
    for await (const chunk of req) {
      source += chunk;
      if (source.length > 12000) return reply(413,{});
    }
    const input=JSON.parse(source);
    if (req.url === "/request-code" && !verified && Object.keys(input).length === 0) {
      code=String(randomInt(100000,1000000));
      expiry=Date.now()+60_000;
      writeFileSync(mailbox,code,{mode:0o600});
      return reply(200,{sent:true});
    }
    if (req.url === "/verify-code" && code && expiry>Date.now() && input.code===code) {
      code=undefined;
      verified=true;
      return reply(200,{verified:true});
    }
    if (req.url === "/archive-and-confirm" && verified && input.accepted===true && input.language==="en" &&
        Array.isArray(input.ink) && input.ink.length>=2) {
      if (failOnce) { failOnce=false; return reply(503,{}); }
      reservation ??= randomBytes(16).toString("hex");
      return reply(200,{reservation});
    }
    return reply(409,{});
  } catch { return reply(400,{}); }
});
server.listen(port,"127.0.0.1");
