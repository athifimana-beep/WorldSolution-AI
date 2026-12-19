interface CountryGeo {
  country: string;
  code: string; // ISO 3166-1 numeric string matching world-atlas/countries-110m.json
  coords: [number, number]; // [lon, lat]
  region: string;
}

const COUNTRY_DIRECTORY: CountryGeo[] = [
  { country: 'Kenya', code: '404', coords: [37.9, 0.02], region: 'East Africa' },
  { country: 'India', code: '356', coords: [78.96, 20.59], region: 'South Asia' },
  { country: 'Bangladesh', code: '050', coords: [90.35, 23.68], region: 'South Asia' },
  { country: 'Nigeria', code: '566', coords: [8.67, 9.08], region: 'West Africa' },
  { country: 'Ethiopia', code: '231', coords: [40.48, 9.14], region: 'East Africa' },
  { country: 'Brazil', code: '076', coords: [-51.92, -14.23], region: 'South America' },
  { country: 'Indonesia', code: '360', coords: [113.92, -0.78], region: 'Southeast Asia' },
  { country: 'Philippines', code: '608', coords: [121.77, 12.87], region: 'Southeast Asia' },
  { country: 'Pakistan', code: '586', coords: [69.34, 30.37], region: 'South Asia' },
  { country: 'United States', code: '840', coords: [-95.71, 37.09], region: 'North America' },
  { country: 'United Kingdom', code: '826', coords: [-3.43, 55.37], region: 'Europe' },
  { country: 'Germany', code: '276', coords: [10.45, 51.16], region: 'Europe' },
  { country: 'France', code: '250', coords: [2.21, 46.22], region: 'Europe' },
  { country: 'Spain', code: '724', coords: [-3.74, 40.46], region: 'Europe' },
  { country: 'Egypt', code: '818', coords: [30.8, 26.82], region: 'North Africa' },
  { country: 'South Africa', code: '710', coords: [22.93, -30.55], region: 'Southern Africa' },
  { country: 'Morocco', code: '504', coords: [-7.09, 31.79], region: 'North Africa' },
  { country: 'Ghana', code: '288', coords: [-1.02, 7.94], region: 'West Africa' },
  { country: 'Tanzania', code: '834', coords: [34.88, -6.36], region: 'East Africa' },
  { country: 'Uganda', code: '800', coords: [32.29, 1.37], region: 'East Africa' },
  { country: 'Mexico', code: '484', coords: [-102.55, 23.63], region: 'North America' },
  { country: 'Peru', code: '604', coords: [-75.01, -9.19], region: 'South America' },
  { country: 'Colombia', code: '170', coords: [-74.29, 4.57], region: 'South America' },
  { country: 'Chile', code: '152', coords: [-71.54, -35.67], region: 'South America' },
  { country: 'Vietnam', code: '704', coords: [108.27, 14.05], region: 'Southeast Asia' },
  { country: 'Thailand', code: '764', coords: [100.99, 15.87], region: 'Southeast Asia' },
  { country: 'Malaysia', code: '458', coords: [101.97, 4.21], region: 'Southeast Asia' },
  { country: 'Nepal', code: '524', coords: [84.12, 28.39], region: 'South Asia' },
  { country: 'Sri Lanka', code: '144', coords: [80.77, 7.87], region: 'South Asia' },
  { country: 'Japan', code: '392', coords: [138.25, 36.2], region: 'East Asia' },
  { country: 'China', code: '156', coords: [104.19, 35.86], region: 'East Asia' },
  { country: 'Australia', code: '036', coords: [133.77, -25.27], region: 'Oceania' },
  { country: 'Canada', code: '124', coords: [-106.34, 56.13], region: 'North America' },
  { country: 'Jordan', code: '400', coords: [36.23, 30.58], region: 'Middle East' },
  { country: 'Yemen', code: '887', coords: [48.51, 15.55], region: 'Middle East' },
  { country: 'Sudan', code: '729', coords: [30.21, 12.86], region: 'East Africa' },
  { country: 'Somalia', code: '706', coords: [46.19, 5.15], region: 'East Africa' },
  { country: 'Senegal', code: '686', coords: [-14.45, 14.49], region: 'West Africa' },
  { country: 'Madagascar', code: '450', coords: [46.86, -18.76], region: 'East Africa' },
  { country: 'Cambodia', code: '116', coords: [104.99, 12.56], region: 'Southeast Asia' },
  { country: 'Argentina', code: '032', coords: [-63.61, -38.41], region: 'South America' },
  { country: 'Turkey', code: '792', coords: [35.24, 38.96], region: 'Middle East / Europe' },
  { country: 'Ukraine', code: '804', coords: [31.16, 48.37], region: 'Europe' },
  { country: 'Singapore', code: '702', coords: [103.82, 1.35], region: 'Southeast Asia' },
  { country: 'Rwanda', code: '646', coords: [29.87, -1.94], region: 'East Africa' },
  { country: 'Zambia', code: '894', coords: [27.84, -13.13], region: 'Southern Africa' },
];

export function resolveCountryGeo(input: string): {
  country: string;
  countryCode: string;
  coordinates: [number, number];
  region: string;
} {
  const normalized = input.trim().toLowerCase();
  const match = COUNTRY_DIRECTORY.find(
    (entry) =>
      normalized === entry.country.toLowerCase() ||
      normalized.includes(entry.country.toLowerCase())
  );
  if (match) {
    return {
      country: match.country,
      countryCode: match.code,
      coordinates: match.coords,
      region: match.region,
    };
  }
  return {
    country: input.trim() || 'Unspecified Region',
    countryCode: '000',
    coordinates: [0, 20],
    region: input.trim() || 'Global',
  };
}

export const SUPPORTED_COUNTRIES = COUNTRY_DIRECTORY.map((c) => c.country).sort();
