export type PinType = 'outlet' | 'light' | 'ac' | 'water_heater';

export interface BlueprintPin {
  id: string;
  x: number;
  y: number;
  type: PinType;
}

export const LOAD_PRESETS: Record<PinType, { label: string; watts: number; unitPrice: number }> = {
  outlet:       { label: 'Convenience Outlet', watts: 180,  unitPrice: 350 },
  light:        { label: 'LED Lighting Point', watts: 100,  unitPrice: 250 },
  ac:           { label: 'AC Unit (1.5 HP)',   watts: 1500, unitPrice: 1800 },
  water_heater: { label: 'Water Heater',       watts: 3500, unitPrice: 2200 },
};

export function recommendWireAndBreaker(watts: number, voltage = 230) {
  const amps = watts / voltage;
  const designAmps = amps * 1.25;

  if (designAmps <= 15) return { amps, breaker: '15A', wire: '2.0 mm² (14 AWG) THHN' };
  if (designAmps <= 20) return { amps, breaker: '20A', wire: '3.5 mm² (12 AWG) THHN' };
  if (designAmps <= 30) return { amps, breaker: '30A', wire: '5.5 mm² (10 AWG) THHN' };
  if (designAmps <= 40) return { amps, breaker: '40A', wire: '8.0 mm² (8 AWG) THHN' };
  return { amps, breaker: '60A', wire: '14.0 mm² (6 AWG) THHN' };
}

export function calculateBOQ(pins: BlueprintPin[], estMetersPerPin = 8) {
  const counts: Record<PinType, number> = { outlet: 0, light: 0, ac: 0, water_heater: 0 };
  let totalWatts = 0;

  for (const pin of pins) {
    counts[pin.type] += 1;
    totalWatts += LOAD_PRESETS[pin.type].watts;
  }

  const wireMeters = pins.length * estMetersPerPin;
  const wireCost = wireMeters * 48;
  const deviceCost = (Object.keys(counts) as PinType[]).reduce(
    (sum, k) => sum + counts[k] * LOAD_PRESETS[k].unitPrice,
    0
  );
  const laborCost = Math.round((wireCost + deviceCost) * 0.35);
  const spec = recommendWireAndBreaker(totalWatts);

  return {
    counts,
    totalWatts,
    wireMeters,
    wireCost,
    deviceCost,
    laborCost,
    grandTotal: wireCost + deviceCost + laborCost,
    ...spec,
  };
}
