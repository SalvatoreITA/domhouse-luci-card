# 💡 DomHouse Luci Card

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
[![version](https://img.shields.io/badge/version-v1.2.2-blue.svg)](https://github.com/SalvatoreITA/domhouse-luci-card/releases)
[![license](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)
[![maintainer](https://img.shields.io/badge/maintainer-Salvatore_Lentini_--_DomHouse.it-green.svg)](https://www.domhouse.it)

## 📖 Descrizione

Card Lovelace per il custom component **[Centro Controllo Luci](https://github.com/SalvatoreITA/Centro-Controllo-Luci)**: stato delle luci, programmazione a orario o col sole, giorni e notifiche in una card compatta.

![Anteprima della card](images/preview.png)

## ✨ Caratteristiche

- **Luci accese** sul totale e modalità attiva, a colpo d'occhio.
- **Orario, Sole o Manuale**: cambi programmazione con un tocco.
- **Accendi e Spegni** tutte le luci selezionate.
- **Orari o soglie del sole** sempre visibili, con l'indicazione se oggi è un giorno programmato.
- **Pulsanti in basso** che aprono un pannello alla volta:
  - **Luci**: accendi, spegni ed escludi le singole luci dalla programmazione.
  - **Orari / Elevazione sole**: accetta anche i decimali e mostra dov'è il sole adesso.
  - **Giorni**: i giorni della settimana programmati.
  - **Notifiche**: il push e l'ultima azione eseguita.
- **Si configura da sola**: scegli il gruppo e trova tutte le altre entità.
- **Editor grafico**, senza scrivere YAML.
- **Tema chiaro e scuro**: usa i colori del tuo tema.
- **Nessuna dipendenza**: non servono altre card.

## 📋 Requisiti

Serve il custom component **[Centro Controllo Luci](https://github.com/SalvatoreITA/Centro-Controllo-Luci)**.

## 📦 Installazione

### Opzione A — HACS (consigliata)

1. In HACS apri il menu **⋮ → Repository personalizzati**.
2. Incolla `https://github.com/SalvatoreITA/domhouse-luci-card`, tipo **Dashboard**, poi **Aggiungi**.
3. Cerca **DomHouse Luci Card** e scaricala.
4. Ricarica la pagina del browser (**Ctrl + F5**).

### Opzione B — Manuale

1. Copia `domhouse-luci-card.js` nella cartella `config/www/`.
2. Vai in **Impostazioni → Plance → ⋮ → Risorse** e aggiungi:
   - URL: `/local/domhouse-luci-card.js?v=1.2.2`
   - Tipo: **Modulo JavaScript**
3. Ricarica la pagina del browser (**Ctrl + F5**).

> ℹ️ Se non vedi la voce **Risorse**, attiva la **Modalità avanzata** nel tuo profilo utente.

## ⚙️ Configurazione

Modifica la plancia → **Aggiungi scheda** → cerca **DomHouse Luci Card** e scegli il gruppo. Serve una card per ogni gruppo.

In YAML:

```yaml
type: custom:domhouse-luci-card
entity: sensor.luci_esterno_stato
name: Luci Esterno
open_panel: none
```

| Opzione | Obbligatoria | Default | Descrizione |
| ----- | ----- | ----- | ----- |
| `entity` | Sì | prima trovata | Il sensore *Stato* di Centro Controllo Luci. |
| `name` | No | nome del gruppo | Titolo della card. |
| `open_panel` | No | `none` | Pannello aperto all'avvio: `none`, `luci`, `prog` (orari o soglie), `giorni`, `notifiche`. |

Toccando l'intestazione o il nome di una luce si apre il dettaglio dell'entità.

## 🔧 Problemi comuni

- **"Custom element doesn't exist"**: la risorsa non è caricata. Ricarica con **Ctrl + F5** e controlla che sia presente in **Risorse**.
- **"Entità non trovata"**: installa e configura prima Centro Controllo Luci, poi scegli di nuovo il gruppo.
- **Mancano orari, giorni o interruttori**: non rinominare gli entity_id creati dall'integrazione, la card li trova dal nome del gruppo.
- **Vedo ancora la versione vecchia dopo un aggiornamento**: svuota la cache del browser o dell'app. Con l'installazione manuale cambia anche il numero dopo `?v=`.

## ☕ Supporta il Progetto

Ogni piccolo supporto fa un'enorme differenza: mi aiuta a mantenere vivo l'entusiasmo e mi stimola a creare e condividere nuove soluzioni per la community. Grazie di cuore per il tuo aiuto! 🚀

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/salvatore_dh)

## 📄 Licenza

Distribuita con licenza [MIT](LICENSE).

## ❤️ Crediti
Sviluppato da [Salvatore Lentini - DomHouse.it](https://www.domhouse.it)
