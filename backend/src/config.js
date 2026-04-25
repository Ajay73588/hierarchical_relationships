const path = require("path");

const DEFAULTS = {
  userId: "yourname_ddmmyyyy",
  emailId: "your.email@college.edu",
  collegeRollNumber: "YOURROLLNO",
  port: 3000,
  frontendDir: path.resolve(__dirname, "../../frontend"),
};

function getConfig() {
  return {
    userId: process.env.USER_ID || DEFAULTS.userId,
    emailId: process.env.EMAIL_ID || DEFAULTS.emailId,
    collegeRollNumber:
      process.env.COLLEGE_ROLL_NUMBER || DEFAULTS.collegeRollNumber,
    port: Number(process.env.PORT || DEFAULTS.port),
    frontendDir: DEFAULTS.frontendDir,
  };
}

module.exports = {
  getConfig,
};
