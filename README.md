# XML ⇄ JSON ⇄ YAML Converter (with XSD validation)

Mini project for the module **Échange de données et interopérabilité** (Master WISD, Pr. El Habib Nfaoui).

A Node.js web application that converts data between **XML**, **JSON** and **YAML**.
The XML is checked with an **XML parser** (well-formed) and validated against an **XSD schema** (valid).

## Live demo

👉 https://xml-json-converter-five.vercel.app

Hosted for free on Vercel (no installation needed: open the link, choose a format in **From**, click **Load example**, then **Convert**).

## Features

- XML → JSON, JSON → XML
- Bonus: JSON ⇄ YAML and XML ⇄ YAML
- XSD validation:
  - XML input → validated **before** the conversion
  - XML output → validated **after** the conversion
- Clear error messages (line number, broken XSD rule)
- Example included: **ETML** (Endurance Training Markup Language, the training-sessions journal), available in XML, JSON and YAML

## Technologies

| Part | Library |
|---|---|
| Web server / REST API | Express |
| XML parser and builder | fast-xml-parser |
| XSD validation | xmllint-wasm (libxml2 compiled to WebAssembly) |
| YAML | js-yaml |
| Front-end | HTML + CSS + JavaScript (fetch) |

## Run the project

```
npm install
npm start
```

Then open http://localhost:3000

## REST API

| Method | URL | Body | Result |
|---|---|---|---|
| GET | `/api/samples` | - | the ETML example in XML, JSON and YAML + its XSD |
| POST | `/api/validate` | `{ "xml": "...", "xsd": "..." }` | well-formed? valid? errors |
| POST | `/api/convert` | `{ "from": "xml", "to": "json", "input": "...", "xsd": "..." }` | converted text + validation |

`from` and `to` can be `xml`, `json` or `yaml`. The `xsd` field is optional.

Status codes: **200** OK, **400** bad request (syntax error in JSON/YAML), **422** XML not well-formed or not valid.

## Mapping rules (XML ⇄ JSON)

| XML | JSON |
|---|---|
| element `<lieu>Fès</lieu>` | `"lieu": "Fès"` |
| attribute `type="course"` | `"@type": "course"` |
| text of an element that has attributes | `"#text": "5.5"` |
| repeated elements `<seance>` | an array `"seance": [ ... ]` |

The JSON must have **one root key**, like an XML document has one root element.

## Project structure

```
app.js               Express app: REST API + static web page
server.js            starts the app on the PC (npm start)
api/index.js         entry point for Vercel (online hosting)
vercel.json          Vercel configuration
src/converter.js     conversion and validation logic
public/index.html    user interface
samples/etml.xml     example document
samples/etml.xsd     rules of the ETML language
```
