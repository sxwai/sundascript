// Runtime frontend SundaUI, disajikan sebagai /sunda-ui.js
const { pasangRuntime } = require("./runtime");

const sundaUIRuntime = `(${pasangRuntime.toString()})(window);\n`;

module.exports = { sundaUIRuntime };
