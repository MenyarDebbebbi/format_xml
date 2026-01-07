import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import DataManager from "./data-manager.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const dataManager = new DataManager();

app.use(express.json());
app.use(express.text({ type: "text/plain", limit: "10mb" }));
app.use(express.static(__dirname));

app.post("/api/data", (req, res) => {
  try {
    if (Array.isArray(req.body)) {
      const newItems = dataManager.addMultipleData(req.body);
      res.json({ success: true, data: newItems, count: newItems.length });
    } else {
      const newItem = dataManager.addData(req.body);
      res.json({ success: true, data: newItem });
    }
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get("/api/data", (req, res) => {
  res.json({ success: true, data: dataManager.getAllData() });
});

app.delete("/api/data", (req, res) => {
  dataManager.clearData();
  res.json({ success: true, message: "Toutes les données ont été supprimées" });
});

app.post("/api/import/csv", (req, res) => {
  try {
    if (!req.body || typeof req.body !== "string") {
      return res.status(400).json({
        success: false,
        error: "Le corps de la requête doit contenir du texte CSV",
      });
    }

    const importedItems = dataManager.importFromCSV(req.body);
    res.json({
      success: true,
      data: importedItems,
      count: importedItems.length,
      message: `${importedItems.length} facture(s) importée(s) avec succès`,
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.get("/api/export/:format", async (req, res) => {
  const format = req.params.format.toLowerCase();
  const filename = `export_${Date.now()}.${format}`;

  try {
    let buffer;
    let contentType;

    switch (format) {
      case "xml":
        buffer = dataManager.exportToXMLBuffer();
        contentType = "application/xml";
        break;
      case "csv":
        buffer = await dataManager.exportToCSVBuffer();
        contentType = "text/csv";
        break;
      case "pdf":
        buffer = await dataManager.exportToPDFBuffer();
        contentType = "application/pdf";
        break;
      default:
        return res
          .status(400)
          .json({ success: false, error: "Format non supporté" });
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
