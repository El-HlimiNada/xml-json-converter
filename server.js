// server.js
// Start the application on the PC: npm start -> http://localhost:3000

const app = require("./app");
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Converter running on http://localhost:${PORT}`);
});
