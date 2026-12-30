import { useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';

export type Forecast = Schemas['Forecast'];
export type ForecastDeal = Schemas['ForecastDeal'];

export const useForecast = () =>
  useQuery({ queryKey: ['forecast'], queryFn: () => api.get<Forecast>('/insights/forecast') });
