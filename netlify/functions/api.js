const serverless = require("serverless-http");
const app = require("../../server");
const handler = serverless(app, { binary: ["image/*", "application/manifest+json", "application/octet-stream"] });
exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  if (event.path && event.path.startsWith("/.netlify/functions/api")) {
    event.path = event.path.slice("/.netlify/functions/api".length) || "/";
  }
  return handler(event, context);
};
