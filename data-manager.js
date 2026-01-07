import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { create } from "xmlbuilder2";
import { createObjectCsvWriter } from "csv-writer";
import { parse } from "csv-parse/sync";

class DataManager {
  constructor() {
    this.data = [];
  }

  addData(item) {
    if (!item || typeof item !== "object") {
      throw new Error("Les données doivent être un objet");
    }
    const newItem = {
      id: this.data.length + 1,
      ...item,
      createdAt: new Date().toISOString(),
    };
    this.data.push(newItem);
    console.log(`Donnée ajoutée avec succès (ID: ${newItem.id})`);
    return newItem;
  }

  addMultipleData(items) {
    if (!Array.isArray(items)) {
      throw new Error("Les données doivent être un tableau");
    }
    items.forEach((item) => this.addData(item));
    return this.data;
  }

  getAllData() {
    return this.data;
  }

  getDataById(id) {
    return this.data.find((item) => item.id === id);
  }

  exportToXML(filename = "export.xml") {
    try {
      if (this.data.length === 0) {
        const root = create({ version: "1.0", encoding: "UTF-8" })
          .ele("data")
          .att("exportedAt", new Date().toISOString());
        root.ele("factures");
        const xml = root.end({ prettyPrint: true });
        const filePath = path.join(process.cwd(), filename);
        fs.writeFileSync(filePath, xml, "utf8");
        console.log(`Export XML réussi: ${filePath}`);
        return filePath;
      }

      const root = create({ version: "1.0", encoding: "UTF-8" })
        .ele("data")
        .att("exportedAt", new Date().toISOString());

      const facturesElement = root.ele("factures");

      this.data.forEach((item) => {
        const factureElement = facturesElement.ele("facture");

        Object.keys(item).forEach((key) => {
          if (key === "id" || key === "createdAt") {
            return;
          }

          const value = item[key];
          if (value !== undefined && value !== null && value !== "") {
            const xmlName = this.toValidXMLName(key);
            if (xmlName && xmlName.length > 0) {
              try {
                const stringValue = String(value);
                factureElement.ele(xmlName).txt(stringValue);
              } catch (error) {
                console.warn(
                  `Impossible de créer l'élément XML pour "${key}": ${error.message}`
                );
              }
            }
          }
        });
      });

      const xml = root.end({ prettyPrint: true });
      const filePath = path.join(process.cwd(), filename);
      fs.writeFileSync(filePath, xml, "utf8");
      console.log(`Export XML réussi: ${filePath}`);
      return filePath;
    } catch (error) {
      console.error("Erreur lors de l'export XML:", error);
      throw new Error(`Erreur lors de l'export XML: ${error.message}`);
    }
  }

  exportToCSV(filename = "export.csv") {
    if (this.data.length === 0) {
      throw new Error("Aucune donnée à exporter");
    }

    const headers = Object.keys(this.data[0]).map((key) => ({
      id: key,
      title: key,
    }));

    const csvWriter = createObjectCsvWriter({
      path: filename,
      header: headers,
    });

    return csvWriter
      .writeRecords(this.data)
      .then(() => {
        console.log(`Export CSV réussi: ${filename}`);
        return filename;
      })
      .catch((error) => {
        console.error("Erreur lors de l'export CSV:", error);
        throw error;
      });
  }

  exportToPDF(filename = "export.pdf") {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument();
        const filePath = path.join(process.cwd(), filename);
        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        doc.fontSize(20).text("Export des Factures", { align: "center" });
        doc.moveDown();

        if (this.data.length === 0) {
          doc.fontSize(12).text("Aucune facture disponible.");
        } else {
          this.data.forEach((item, index) => {
            doc.fontSize(16).text(`Facture ${index + 1}`, { underline: true });
            doc.moveDown(0.5);

            const factureFields = [
              { key: "Client", label: "Client" },
              {
                key: "Conditions de paiement",
                label: "Conditions de paiement",
              },
              { key: "Date d'émission", label: "Date d'émission" },
              { key: "fodec", label: "FODEC" },
              { key: "Ligne de produits", label: "Ligne de produits" },
              { key: "Montant en lettres", label: "Montant en lettres" },
              { key: "Numéro de document", label: "Numéro de document" },
              { key: "Remise", label: "Remise" },
              { key: "Remise inclue", label: "Remise inclue" },
              { key: "Reste à payer", label: "Reste à payer" },
              { key: "timbre", label: "Timbre" },
              { key: "Total HT", label: "Total HT" },
              { key: "Total TTC", label: "Total TTC" },
              { key: "Total TVA", label: "Total TVA" },
              { key: "TVA inclue", label: "TVA inclue" },
              { key: "État de facture", label: "État de facture" },
            ];

            factureFields.forEach((field) => {
              const value = item[field.key];
              if (value !== undefined && value !== null && value !== "") {
                doc
                  .fontSize(11)
                  .fillColor("black")
                  .text(`${field.label}:`, { continued: true })
                  .fillColor("blue")
                  .text(` ${String(value)}`);
              }
            });

            doc.moveDown();
            if (index < this.data.length - 1) {
              doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
              doc.moveDown();
            }
          });
        }

        doc.end();

        stream.on("finish", () => {
          console.log(`Export PDF réussi: ${filePath}`);
          resolve(filePath);
        });

        stream.on("error", reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  async exportAll(formats = ["xml", "csv", "pdf"], baseFilename = "export") {
    const results = {};

    for (const format of formats) {
      try {
        const filename = `${baseFilename}.${format}`;

        switch (format.toLowerCase()) {
          case "xml":
            results.xml = this.exportToXML(filename);
            break;
          case "csv":
            results.csv = await this.exportToCSV(filename);
            break;
          case "pdf":
            results.pdf = await this.exportToPDF(filename);
            break;
          default:
            console.warn(`Format non supporté: ${format}`);
        }
      } catch (error) {
        console.error(`Erreur lors de l'export ${format}:`, error.message);
        results[format] = { error: error.message };
      }
    }

    return results;
  }

  clearData() {
    this.data = [];
    console.log("Toutes les données ont été supprimées");
  }

  toValidXMLName(name) {
    if (!name || typeof name !== "string") {
      return "field";
    }

    let result = name
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['"]/g, "")
      .replace(/[\s_-]+(.)/g, (_, char) => char.toUpperCase())
      .replace(/^./, (char) => char.toUpperCase())
      .replace(/[^a-zA-Z0-9]/g, "");

    if (!result || result.length === 0) {
      result = "Field";
    }

    if (/^[0-9]/.test(result)) {
      result = "Field" + result;
    }

    if (!/^[a-zA-Z]/.test(result)) {
      result = "Field" + result;
    }

    return result;
  }

  exportToXMLBuffer() {
    try {
      if (this.data.length === 0) {
        const root = create({ version: "1.0", encoding: "UTF-8" })
          .ele("data")
          .att("exportedAt", new Date().toISOString());
        root.ele("factures");
        const xml = root.end({ prettyPrint: true });
        return Buffer.from(xml, "utf8");
      }

      const root = create({ version: "1.0", encoding: "UTF-8" })
        .ele("data")
        .att("exportedAt", new Date().toISOString());

      const facturesElement = root.ele("factures");

      this.data.forEach((item) => {
        const factureElement = facturesElement.ele("facture");

        Object.keys(item).forEach((key) => {
          if (key === "id" || key === "createdAt") {
            return;
          }

          const value = item[key];
          if (value !== undefined && value !== null && value !== "") {
            const xmlName = this.toValidXMLName(key);
            if (xmlName && xmlName.length > 0) {
              try {
                const stringValue = String(value);
                factureElement.ele(xmlName).txt(stringValue);
              } catch (error) {
                console.warn(
                  `Impossible de créer l'élément XML pour "${key}": ${error.message}`
                );
              }
            }
          }
        });
      });

      const xml = root.end({ prettyPrint: true });
      return Buffer.from(xml, "utf8");
    } catch (error) {
      console.error("Erreur lors de l'export XML:", error);
      throw new Error(`Erreur lors de l'export XML: ${error.message}`);
    }
  }

  async exportToCSVBuffer() {
    if (this.data.length === 0) {
      throw new Error("Aucune donnée à exporter");
    }

    const headers = Object.keys(this.data[0]);
    const csvRows = [headers.join(",")];

    this.data.forEach((item) => {
      const row = headers.map((header) => {
        const value = item[header];
        if (value === null || value === undefined) {
          return "";
        }
        const stringValue = String(value);
        if (
          stringValue.includes(",") ||
          stringValue.includes('"') ||
          stringValue.includes("\n")
        ) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      });
      csvRows.push(row.join(","));
    });

    return Buffer.from(csvRows.join("\n"), "utf8");
  }

  exportToPDFBuffer() {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument();
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        doc.fontSize(20).text("Export des Factures", { align: "center" });
        doc.moveDown();

        if (this.data.length === 0) {
          doc.fontSize(12).text("Aucune facture disponible.");
        } else {
          this.data.forEach((item, index) => {
            doc.fontSize(16).text(`Facture ${index + 1}`, { underline: true });
            doc.moveDown(0.5);

            const factureFields = [
              { key: "Client", label: "Client" },
              {
                key: "Conditions de paiement",
                label: "Conditions de paiement",
              },
              { key: "Date d'émission", label: "Date d'émission" },
              { key: "fodec", label: "FODEC" },
              { key: "Ligne de produits", label: "Ligne de produits" },
              { key: "Montant en lettres", label: "Montant en lettres" },
              { key: "Numéro de document", label: "Numéro de document" },
              { key: "Remise", label: "Remise" },
              { key: "Remise inclue", label: "Remise inclue" },
              { key: "Reste à payer", label: "Reste à payer" },
              { key: "timbre", label: "Timbre" },
              { key: "Total HT", label: "Total HT" },
              { key: "Total TTC", label: "Total TTC" },
              { key: "Total TVA", label: "Total TVA" },
              { key: "TVA inclue", label: "TVA inclue" },
              { key: "État de facture", label: "État de facture" },
            ];

            factureFields.forEach((field) => {
              const value = item[field.key];
              if (value !== undefined && value !== null && value !== "") {
                doc
                  .fontSize(11)
                  .fillColor("black")
                  .text(`${field.label}:`, { continued: true })
                  .fillColor("blue")
                  .text(` ${String(value)}`);
              }
            });

            doc.moveDown();
            if (index < this.data.length - 1) {
              doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
              doc.moveDown();
            }
          });
        }

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  importFromCSV(csvText) {
    try {
      const records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
      });

      const importedItems = [];

      records.forEach((record) => {
        const facture = {};

        Object.keys(record).forEach((key) => {
          const value = record[key];
          if (value !== undefined && value !== null && value.trim() !== "") {
            facture[key] = value.trim();
          }
        });

        if (Object.keys(facture).length > 0) {
          const newItem = this.addData(facture);
          importedItems.push(newItem);
        }
      });

      console.log(`${importedItems.length} facture(s) importée(s) avec succès`);
      return importedItems;
    } catch (error) {
      console.error("Erreur lors de l'import CSV:", error);
      throw new Error(`Erreur lors de l'import CSV: ${error.message}`);
    }
  }
}

export default DataManager;
