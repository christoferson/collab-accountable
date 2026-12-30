import { useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';

export type Forecast = Schemas['Forecast'];
export type ForecastDeal = Schemas['ForecastDeal'];

export const useForecast = () =>
  useQuery({ queryKey: ['forecast'], queryFn: () => api.get<Forecast>('/insights/forecast') });

export type ColdDeal = Schemas['ColdDeal'];

export const useGoingCold = () =>
  useQuery({ queryKey: ['going-cold'], queryFn: () => api.get<Schemas['GoingCold']>('/insights/going-cold') });
