var exec = require("cordova/exec");
module.exports = {
  print: function (name, success, error) { exec(success, error, "KPrint", "print", [name]); }
};
