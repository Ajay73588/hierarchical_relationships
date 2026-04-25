const express = require("express");
const cors = require("cors");
const path = require("path");

const { getConfig } = require("./config");
const { processHierarchyData } = require("./treeProcessor");

const config = getConfig();
const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/bfhl", (req, res) => {
  if (!req.is("application/json")) {
    return res.status(415).json({
      error: "Content-Type must be application/json.",
    });
  }

  if (!req.body || !Array.isArray(req.body.data)) {
    return res.status(400).json({
      error: 'Request body must include a "data" array.',
    });
  }

  const response = processHierarchyData(req.body.data, {
    userId: config.userId,
    emailId: config.emailId,
    collegeRollNumber: config.collegeRollNumber,
  });

  return res.status(200).json(response);
});

app.use(express.static(config.frontendDir));

app.get("*", (_req, res) => {
  res.sendFile(path.join(config.frontendDir, "index.html"));
});

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
