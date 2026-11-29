import app from "../backend/app.js";

export default function handler(req, res) {
  const requestUrl = new URL(req.url, "http://localhost");
  const apiPath = requestUrl.searchParams.get("path") || "";
  requestUrl.searchParams.delete("path");
  req.url = `/api/${apiPath}${requestUrl.search}`;
  return app(req, res);
}
