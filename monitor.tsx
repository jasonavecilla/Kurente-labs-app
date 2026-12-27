import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { supabase } from '../lib/supabase';

export default function MonitorScreen() {
  const [reading, setReading] = useState({ voltage: 230.0, current_amps: 0, watts: 0, panel_temp_c: 0 });
  const [alerts, setAlerts] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: latest } = await supabase
        .from('iot_readings')
        .select('voltage, current_amps, watts, panel_temp_c')
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latest) setReading(latest);

      const { data: activeAlerts } = await supabase
        .from('iot_alerts')
        .select('id, severity, message, is_acknowledged, created_at')
        .eq('is_acknowledged', false)
        .order('created_at', { ascending: false })
        .limit(5);
      if (activeAlerts) setAlerts(activeAlerts);
    })();

    const channel = supabase
      .channel('iot-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'iot_readings' },
        (payload) => setReading(payload.new as any)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'iot_alerts' },
        (payload) => setAlerts((prev) => [payload.new, ...prev])
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const acknowledge = async (id: string) => {
    await supabase.from('iot_alerts').update({ is_acknowledged: true }).eq('id', id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Live Panelboard Telemetry</Text>
      <View style={styles.grid}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Voltage</Text>
          <Text style={styles.metricVal}>{reading.voltage} V</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Current</Text>
          <Text style={styles.metricVal}>{reading.current_amps} A</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Active Load</Text>
          <Text style={styles.metricVal}>{Math.round(reading.watts)} W</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Panel Temp</Text>
          <Text style={styles.metricVal}>{reading.panel_temp_c} °C</Text>
        </View>
      </View>

      <Text style={styles.subTitle}>Active Alerts ({alerts.length})</Text>
      {alerts.length === 0 ? (
        <View style={styles.okBox}><Text style={{ color: '#166534', fontWeight: '600' }}>All circuits nominal.</Text></View>
      ) : (
        alerts.map((a) => (
          <View key={a.id} style={styles.alertBox}>
            <Text style={styles.alertText}>{a.severity.toUpperCase()}: {a.message}</Text>
            <TouchableOpacity onPress={() => acknowledge(a.id)}>
              <Text style={styles.ackBtn}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  subTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { width: '48%', backgroundColor: '#FFF', padding: 16, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  metricLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  metricVal: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  okBox: { backgroundColor: '#DCFCE7', padding: 14, borderRadius: 12 },
  alertBox: { backgroundColor: '#FEE2E2', padding: 14, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertText: { color: '#991B1B', fontWeight: '700', flex: 1 },
  ackBtn: { color: '#991B1B', fontWeight: '800', marginLeft: 12 },
});
