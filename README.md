# Gestionnaire de Données - Export PDF, XML, CSV

Application web pour ajouter des données et les exporter en différents formats (PDF, XML, CSV).

## Installation

```bash
yarn install
```

## Utilisation

### Démarrer le serveur

```bash
yarn start
```

Le serveur démarre sur `http://localhost:3000`

### Interface Graphique

1. Ouvrez votre navigateur et allez sur `http://localhost:3000`
2. Remplissez le formulaire avec les données (Nom, Email, Âge, Ville)
3. Cliquez sur "Ajouter la donnée"
4. Répétez pour ajouter plusieurs données
5. Choisissez le format de téléchargement (XML, CSV ou PDF)
6. Cliquez sur le bouton correspondant pour télécharger

### Utilisation programmatique

```javascript
import DataManager from './data-manager.js';

const manager = new DataManager();

manager.addData({
  nom: 'John Doe',
  email: 'john@example.com',
  age: 30
});

await manager.exportToPDF('mon-export.pdf');
await manager.exportToCSV('mon-export.csv');
manager.exportToXML('mon-export.xml');

await manager.exportAll(['xml', 'csv', 'pdf'], 'mes-donnees');
```

## API Endpoints

- `POST /api/data` - Ajouter une donnée
- `GET /api/data` - Récupérer toutes les données
- `DELETE /api/data` - Supprimer toutes les données
- `GET /api/export/:format` - Télécharger un export (xml, csv, pdf)

## Méthodes disponibles

- `addData(item)` - Ajouter une donnée
- `addMultipleData(items)` - Ajouter plusieurs données
- `getAllData()` - Récupérer toutes les données
- `getDataById(id)` - Récupérer une donnée par ID
- `exportToXML(filename)` - Exporter en XML
- `exportToCSV(filename)` - Exporter en CSV (async)
- `exportToPDF(filename)` - Exporter en PDF (async)
- `exportToXMLBuffer()` - Exporter en XML (Buffer)
- `exportToCSVBuffer()` - Exporter en CSV (Buffer, async)
- `exportToPDFBuffer()` - Exporter en PDF (Buffer, async)
- `exportAll(formats, baseFilename)` - Exporter dans tous les formats (async)
- `clearData()` - Supprimer toutes les données

## Formats supportés

- **XML** : Format structuré avec balises
- **CSV** : Format tabulaire compatible Excel
- **PDF** : Document formaté avec mise en page

