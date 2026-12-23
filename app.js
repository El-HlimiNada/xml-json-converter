// app.js
// The Express application: REST API + web page (XML <-> JSON <-> YAML with XSD validation).
// It is used by server.js (on the PC) and by api/index.js (online on Vercel).

const express = require("express");
const fs = require("fs");
const path = require("path");
const { convert, checkXml } = require("./src/converter");

const app = express();

app.use(express.json({ limit: "2mb" }));                   // read JSON request bodies
app.use(express.static(path.join(__dirname, "public")));   // serve the web page

const FORMATS = ["xml", "json", "yaml"];

// GET /api/samples -> the ETML example in the 3 formats (XML, JSON, YAML) + its XSD
// The JSON and YAML versions are made from the XML file with our own converter.
app.get("/api/samples", async (req, res) => {
  try {
    const xml = fs.readFileSync(path.join(__dirname, "samples", "etml.xml"), "utf8");
    const xsd = fs.readFileSync(path.join(__dirname, "samples", "etml.xsd"), "utf8");
    const json = (await convert("xml", "json", xml, xsd)).output;
    const yaml = (await convert("xml", "yaml", xml, xsd)).output;
    res.json({ xml, json, yaml, xsd });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/validate  body: { xml, xsd }
app.post("/api/validate", async (req, res) => {
  const { xml, xsd } = req.body;
  if (!xml) {
    return res.status(400).json({ error: "The field 'xml' is required." });
  }
  try {
    const result = await checkXml(xml, xsd);
    res.status(result.wellFormed && result.valid !== false ? 200 : 422).json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /api/convert  body: { from, to, input, xsd }
app.post("/api/convert", async (req, res) => {
  const { from, to, input, xsd } = req.body;
  if (!FORMATS.includes(from) || !FORMATS.includes(to) || from === to) {
    return res.status(400).json({ error: "'from' and 'to' must be two different formats: xml, json or yaml." });
  }
  if (!input) {
    return res.status(400).json({ error: "The field 'input' is required." });
  }
  try {
    const result = await convert(from, to, input, xsd);
    res.status(result.ok ? 200 : 422).json(result);
  } catch (e) {
    // syntax error in the JSON or YAML, or a JSON that can't become XML
    res.status(400).json({ error: e.message });
  }
});

module.exports = app;
