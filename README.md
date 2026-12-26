# CH Notice & Lease Dates (`ch-kuendigung`)

**Live App**: https://peterkuo.github.io/ch-kuendigung/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable termination & moving-date calculator for **Switzerland (`CH` region only)**. Computes statutory employment notice deadlines under the Swiss Code of Obligations (OR Art. 335a–335c) and residential apartment lease termination dates using cantonal official moving dates (*Ortsübliche Kündigungstermine*, OR Art. 266a–266c).

> **Disclaimer**: For local estimation reference only — not official legal advice. Always check your written employment contract, GAV/CBA, or lease agreement. Based on 2025–2026 Swiss Code of Obligations (OR) statutory notice periods and Mieterverband cantonal moving-date schedules.

## Features

- **Employment Notice (OR Art. 335a–335c)**: Supports Probation (`7 calendar days`, any day), Year 1 (`1 month` to month-end), Years 2–9 (`2 months` to month-end), and 10+ Years (`3 months` to month-end).
- **Apartment Lease Moving Dates (OR Art. 266a–266c)**: Covers Zurich City (`31 Mar / 30 Sep`), Canton ZH / AG / LU / SG / TG / ZG / SZ / VD quarter-ends (`31 Mar / 30 Jun / 30 Sep`), Bern City (`30 Apr / 31 Oct`), Basel / contractual month-end excluding Dec 31, and every month-end including Dec 31 (`3`, `4`, or `6` months notice).
- **Swiss Receipt Principle (*Zugangsprinzip*) & Weekend Warning**: Calculates the exact latest arrival date at the employer/landlord (not postmark), flags when a month-end falls on Saturday or Sunday, and suggests an *Einschreiben* (registered mail) send-by date 3 postal business days prior.
- **Bidirectional Calculation & Upcoming Timeline**: Switch between "From notice receipt date" and "To target exit date", or tap any row in the next 4 official dates list.
- **100% Local & Offline**: All preferences stay in browser `localStorage`. Zero tracking of inputs, zero runtime CDN dependencies.
- **Languages**: Supports German (`de`) and English (`en`) UI (`(A)`-class `CH` region-specific Beta).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ch-kuendigung/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
