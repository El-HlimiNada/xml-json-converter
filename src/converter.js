// converter.js
// All the conversion logic: XML <-> JSON <-> YAML, and XSD validation.

const { XMLParser, XMLBuilder, XMLValidator } = require("fast-xml-parser");
const yaml = require("js-yaml");
const { validateXML } = require("xmllint-wasm");

// Same options for the parser and the builder,
// so XML -> JSON -> XML gives back the same document.
const options = {
  ignoreAttributes: false,     // keep the attributes
  attributeNamePrefix: "@",    // an attribute "type" becomes "@type" in JSON
  textNodeName: "#text",       // the text of an element that also has attributes
  parseTagValue: false,        // keep values as text (the XSD decides the types)
  parseAttributeValue: false,
  ignoreDeclaration: true,     // do not put <?xml ...?> in the JSON
  trimValues: true,
  format: true,                // the builder writes indented XML
  indentBy: "  ",
  suppressEmptyNode: true      // write <br/> instead of <br></br>
};

const parser = new XMLParser(options);
const builder = new XMLBuilder(options);

// 1) Check that the XML is well-formed (correct syntax).
function checkWellFormed(xml) {
  const result = XMLValidator.validate(xml);
  if (result === true) {
    return { wellFormed: true, errors: [] };
  }
  const e = result.err;
  return { wellFormed: false, errors: [`Line ${e.line}: ${e.msg}`] };
}

// 2) Check that the XML respects the rules of the XSD (valid).
async function validateWithXsd(xml, xsd) {
  const result = await validateXML({
    xml: [{ fileName: "document.xml", contents: xml }],
    schema: [xsd]
  });
  return {
    valid: result.valid,
    errors: result.errors.map(e => e.message || e.rawMessage)
  };
}

// 3) Full check: well-formed first, then valid (only if an XSD is given).
async function checkXml(xml, xsd) {
  const wf = checkWellFormed(xml);
  if (!wf.wellFormed) {
    return { checked: Boolean(xsd), wellFormed: false, valid: false, errors: wf.errors };
  }
  if (!xsd || !xsd.trim()) {
    return { checked: false, wellFormed: true, valid: null, errors: [] };
  }
  const v = await validateWithXsd(xml, xsd);
  return { checked: true, wellFormed: true, valid: v.valid, errors: v.errors };
}

// --- conversions between objects and text formats ---

function xmlToObject(xml) {
  return parser.parse(xml);
}

function objectToXml(obj) {
  // the JSON must have exactly one root key, like an XML document has one root element
  const keys = Object.keys(obj || {}).filter(k => !k.startsWith("@"));
  if (typeof obj !== "object" || Array.isArray(obj) || keys.length !== 1) {
    throw new Error("The JSON must be an object with exactly one root key (the root element).");
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + builder.build(obj);
}

function jsonToObject(json) {
  return JSON.parse(json);
}

function objectToJson(obj) {
  return JSON.stringify(obj, null, 2);
}

function yamlToObject(text) {
  return yaml.load(text);
}

function objectToYaml(obj) {
  return yaml.dump(obj, { lineWidth: -1 });
}

// Read the input text into an object, depending on its format.
function readInput(format, text) {
  if (format === "xml") return xmlToObject(text);
  if (format === "json") return jsonToObject(text);
  if (format === "yaml") return yamlToObject(text);
  throw new Error("Unknown input format: " + format);
}

// Write an object into the output format.
function writeOutput(format, obj) {
  if (format === "xml") return objectToXml(obj);
  if (format === "json") return objectToJson(obj);
  if (format === "yaml") return objectToYaml(obj);
  throw new Error("Unknown output format: " + format);
}

// Main function used by the REST API.
// from / to: "xml", "json" or "yaml"
async function convert(from, to, input, xsd) {
  // XML input: we check it BEFORE the conversion
  if (from === "xml") {
    const check = await checkXml(input, xsd);
    if (!check.wellFormed || check.valid === false) {
      return { ok: false, output: "", validation: check };
    }
    const output = writeOutput(to, readInput(from, input));
    return { ok: true, output, validation: check };
  }

  // JSON or YAML input: we convert, and if the result is XML we check it AFTER
  const obj = readInput(from, input);
  const output = writeOutput(to, obj);
  if (to === "xml") {
    const check = await checkXml(output, xsd);
    return { ok: check.valid !== false, output, validation: check };
  }
  return { ok: true, output, validation: { checked: false, wellFormed: null, valid: null, errors: [] } };
}

module.exports = { convert, checkXml };
