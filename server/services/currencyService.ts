import axios from 'axios';

const EXCHANGE_API_BASE = 'https://api.exchangerate-api.com/v4/latest';
const COUNTRIES_API = 'https://restcountries.com/v3.1/all?fields=name,currencies';

interface ConversionResult {
  converted: number;
  rate: number;
}

interface Country {
  name: { common: string };
  currencies: Record<string, { name: string; symbol: string }>;
}

export async function convertCurrency(
  from: string,
  to: string,
  amount: number
): Promise<ConversionResult> {
  try {
    const response = await axios.get(`${EXCHANGE_API_BASE}/${from}`);
    const rates = response.data.rates;
    
    if (!rates[to]) {
      throw new Error(`Currency ${to} not found in rates`);
    }
    
    const rate = rates[to];
    const converted = amount * rate;
    
    return { converted, rate };
  } catch (error) {
    console.error('Currency conversion error:', error);
    return { converted: amount, rate: 1 };
  }
}

export async function getCountries(): Promise<Country[]> {
  try {
    const response = await axios.get(COUNTRIES_API);
    return response.data;
  } catch (error) {
    console.error('Error fetching countries:', error);
    return [];
  }
}

export async function getCountryCurrency(countryName: string): Promise<string> {
  try {
    const countries = await getCountries();
    const country = countries.find(
      (c) => c.name.common.toLowerCase() === countryName.toLowerCase()
    );
    
    if (country && country.currencies) {
      const currencyCode = Object.keys(country.currencies)[0];
      return currencyCode;
    }
    
    return 'USD';
  } catch (error) {
    console.error('Error getting country currency:', error);
    return 'USD';
  }
}
