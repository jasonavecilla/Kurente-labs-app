import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Svg, { Rect, Circle, Text as SvgText } from 'react-native-svg';
import { supabase } from '../lib/supabase';
import { useActiveProperty } from '../lib/useProperty';
import { BlueprintPin, PinType, LOAD_PRESETS, calculateBOQ } from '../lib/pecCalculator';

const PIN_COLORS: Record<PinType, string> = {
  outlet: '#2563EB',
  light: '#EAB308',
  ac: '#0EA5E9',
  water_heater: '#EF4444',
};

export default function EstimateScreen() {
  const { propertyId } = useActiveProperty();
  const [selectedType, setSelectedType] = useState<PinType>('outlet');
  const [pins, setPins] = useState<BlueprintPin[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!propertyId) return;
    (async () => {
      const { data } = await supabase
        .from('estimates')
        .select('pin_layout')
        .eq('property_id', propertyId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (Array.isArray(data?.pin_layout)) setPins(data.pin_layout);
    })();
  }, [propertyId]);

  const boq = calculateBOQ(pins);

  const handlePlacePin = (e: any) => {
    const { locationX, locationY } = e.nativeEvent;
    setPins((prev) => [
      ...prev,
      { id: String(Date.now()), x: Math.round(locationX), y: Math.round(locationY), type: selectedType },
    ]);
  };

  const saveEstimateToSupabase = async () => {
    if (!propertyId) return Alert.alert('Sign in required', 'No active property found for this account.');
    setSaving(true);
    try {
      const { data: estimate, error } = await supabase
        .from('estimates')
        .insert({
          property_id: propertyId,
          pin_layout: pins,
          status: 'quoted',
          total_materials: boq.wireCost + boq.deviceCost,
          total_labor: boq.laborCost,
        })
        .select('id')
        .single();

      if (error) throw error;

      const items = (Object.keys(boq.counts) as PinType[])
        .filter((k) => boq.counts[k] > 0)
        .map((k) => ({
          estimate_id: estimate.id,
          description: LOAD_PRESETS[k].label,
          qty: boq.counts[k],
          unit_price: LOAD_PRESETS[k].unitPrice,
        }));

      if (items.length > 0) {
        await supabase.from('estimate_items').insert(items);
      }

      Alert.alert('Saved', 'Estimate & BOQ items saved to Supabase.');
    } catch (err: any) {
      Alert.alert('Save failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const exportQuotePdf = async () => {
    const html = `
      <h1>Kurente Labs Electrical Estimate</h1>
      <p><b>Estimated Load:</b> ${boq.totalWatts} W (${boq.amps.toFixed(1)} A at 230V)</p>
      <p><b>Suggested Main Protection:</b> ${boq.breaker} / ${boq.wire}</p>
      <hr/>
      <p>Devices & Fixtures: ₱${boq.deviceCost.toLocaleString()}</p>
      <p>Estimated Wiring (${boq.wireMeters}m): ₱${boq.wireCost.toLocaleString()}</p>
      <p>Labor (35%): ₱${boq.laborCost.toLocaleString()}</p>
      <h2>Total Estimate: ₱${boq.grandTotal.toLocaleString()}</h2>
    `;
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.chipRow}>
        {(Object.keys(LOAD_PRESETS) as PinType[]).map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setSelectedType(type)}
            style={[styles.chip, selectedType === type && { backgroundColor: PIN_COLORS[type] }]}
          >
            <Text style={[styles.chipText, selectedType === type && { color: '#FFF' }]}>
              {LOAD_PRESETS[type].label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Pressable onPress={handlePlacePin} style={styles.canvasWrap}>
        <Svg height={220} width="100%" viewBox="0 0 320 220">
          <Rect x="8" y="8" width="304" height="204" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" rx="8" />
          <SvgText x="20" y="26" fontSize="11" fill="#64748B">Tap to place pins</SvgText>
          {pins.map((p) => (
            <React.Fragment key={p.id}>
              <Circle cx={p.x} cy={p.y} r="9" fill={PIN_COLORS[p.type]} />
              <SvgText x={p.x} y={p.y + 3} fontSize="8" fill="#FFF" textAnchor="middle">
                {p.type[0].toUpperCase()}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>
      </Pressable>

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Live BOQ Estimate</Text>
        <Text style={styles.line}>Recommended: {boq.breaker} • {boq.wire}</Text>
        <Text style={styles.total}>Total: ₱{boq.grandTotal.toLocaleString()}</Text>

        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={saveEstimateToSupabase} disabled={saving}>
            <Text style={styles.secondaryText}>{saving ? 'Saving...' : 'Save to Cloud'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={exportQuotePdf}>
            <Text style={styles.primaryText}>Export PDF</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, backgroundColor: '#E2E8F0' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  canvasWrap: { backgroundColor: '#FFF', borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#CBD5E1' },
  summary: { backgroundColor: '#FFF', padding: 16, borderRadius: 14, gap: 6 },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  line: { fontSize: 14, color: '#334155' },
  total: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  primaryBtn: { flex: 1, backgroundColor: '#2563EB', padding: 12, borderRadius: 10, alignItems: 'center' },
  primaryText: { color: '#FFF', fontWeight: '700' },
  secondaryBtn: { flex: 1, padding: 12, borderRadius: 10, backgroundColor: '#E2E8F0', alignItems: 'center' },
  secondaryText: { color: '#0F172A', fontWeight: '700' },
});
