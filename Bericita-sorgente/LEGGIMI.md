# Berici.tà

Questo archivio contiene il sorgente della versione pubblicata, incluse le foto, la tavola cartografica, le tappe, i QR originali, le pagine e i contributi di esempio.

## Partenza da zero in locale

Servono Python 3 e Node.js 24. Apri il Terminale nella cartella estratta ed esegui:

```bash
bash avvia.sh
```

Apri http://localhost:8080. Al primo avvio viene creato un database SQLite vuoto in `dati/`. OpenStreetMap richiede Internet. I QR inclusi puntano al sito pubblico originale.

Il profilo locale è dimostrativo. Crea una sessione per il browser in uso, e uscire termina quella sessione. La versione pubblicata usa l’accesso ChatGPT e il database D1 di Sites. L’archivio include le migrazioni per ripartire da zero, senza esportare account, progressi o contenuti pubblicati dai visitatori.

## Sorgente

- `dist/` contiene pagine, stili, JavaScript e immagini.
- `worker/pages.py` costruisce le pagine di navigazione a partire dal template.
- `worker/index.mjs` contiene le API. `drizzle/` contiene lo schema.
- `locale.mjs` avvia la copia locale con SQLite.
- `.openai/hosting.json` descrive la configurazione originale di Sites. Per pubblicare un sito separato serve configurare una nuova destinazione e un database proprio.
