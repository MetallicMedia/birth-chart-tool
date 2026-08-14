# Birth Chart Tool

A Next.js app that calculates a natal chart from a local birth date, time, and city.

It supports:

- **Western (Tropical)** charts
- **Vedic (Sidereal – Lahiri)** charts

Both systems are calculated from the same birth data. You can view the wheel and placements for each, then copy a text summary or download JSON independently.

## Privacy

All chart calculations run **in the browser** with the [Caelus](https://ephemengine.com) astronomical engine. Birth date and time never leave the device.

The only network request is a city-name lookup through the free [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) (GeoNames, CC BY 4.0), so the app can resolve latitude, longitude, and timezone.

If the exact birth time is unknown, the app uses 12:00 noon and marks the Ascendant and houses as approximate.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build
npm start
```

## Deploy

This is a standard Next.js app and deploys to [Vercel](https://vercel.com) with no environment variables.
