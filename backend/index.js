import app from "./app.js";
import connectToDb from "./src/connectToDb.js";
const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`Gymshark Backend listening on http://localhost:${PORT}`);
  await connectToDb();
});
