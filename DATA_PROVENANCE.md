# BreatheWise Data Provenance

## CPCB ground observations

- Provider: data.gov.in CPCB Real-Time Air Quality Index resource.
- Resource ID: `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`.
- Measurement type: station pollutant measurements grouped by official station name.
- Official CPCB AQI: only values directly published by a verified source may be treated as official.
- Calculated AQI: station pollutant averages are processed using the existing CPCB methodology and are explicitly labelled methodology-calculated.
- Stations require valid provider station metadata and coordinates.
- Original provider `last_update` is preserved as the observation timestamp.
- Retrieval timestamp is generated when BreatheWise obtains the station data.

## Open-Meteo

- Provider: Open-Meteo atmospheric chemistry and weather APIs.
- Use: supplementary location/model telemetry and weather.
- Status: model or satellite/CAMS information, not a CPCB station reading.
- Open-Meteo must not be labelled as official CPCB ground data.

## AQI scales

- Indian CPCB National AQI: supported category mapping.
- US EPA AQI: supported category mapping.
- European AQI: supported category mapping.

Numerical values and category names are not cross-compared as interchangeable scales.

## Freshness

Configurable thresholds:

- Fresh: 60 minutes.
- Delayed: 180 minutes.
- Stale: 720 minutes.
- Unknown: no valid observation timestamp.

`CPCB_FRESH_MINUTES`, `CPCB_DELAYED_MINUTES`, and `CPCB_STALE_MINUTES` are environment-configurable.

## Observation statuses

- Live: source observation is recent enough under the configured threshold.
- Recent/delayed: source observation is older than fresh threshold.
- Stale: source observation exceeds stale threshold.
- Cached: server cache supplied the response.
- Demonstration: calibrated scenario or mock dataset.
- Unavailable: provider credentials, network, timeout or valid response absence.

## Missing pollutant values

Missing values remain `null`. They are never converted to zero.

## Indoor data

Indoor PM2.5 and CO2 values are not measured unless a real sensor integration is provided. Current indoor guidance is estimation/general guidance, not a measured indoor observation.

