import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { useActiveProperty } from '../lib/useProperty';

export default function MilestonesScreen() {
  const { propertyId } = useActiveProperty();
  const [milestones, setMilestones] = useState<any[]>([]);
  const [megger, setMegger] = useState('');

  const loadMilestones = async () => {
    if (!propertyId) return;
    const { data } = await supabase
      .from('project_milestones')
      .select('id, stage, status, megger_test_mohm')
      .eq('property_id', propertyId)
      .order('updated_at', { ascending: true });
    if (data) setMilestones(data);
  };

  useEffect(() => {
    loadMilestones();
  }, [propertyId]);

  const toggleStatus = async (m: any) => {
    const nextStatus = m.status === 'approved' ? 'in_progress' : 'approved';
    await supabase
      .from('project_milestones')
      .update({ status: nextStatus, signed_off_at: nextStatus === 'approved' ? new Date().toISOString() : null })
      .eq('id', m.id);
    loadMilestones();
  };

  const saveMeggerResult = async () => {
    const testingStage = milestones.find((m) => m.stage === 'testing');
    if (!testingStage) return Alert.alert('Missing stage', 'Create a "testing" milestone row first.');

    await supabase
      .from('project_milestones')
      .update({ megger_test_mohm: Number(megger) })
      .eq('id', testingStage.id);
    Alert.alert('Saved', `Megger test (${megger} MΩ) recorded.`);
    loadMilestones();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Project Compliance & Logbook</Text>

      {milestones.map((m) => (
        <TouchableOpacity key={m.id} style={styles.card} onPress={() => toggleStatus(m)}>
          <Text style={styles.stageText}>
            {m.status === 'approved' ? '✅' : '⬜'}  {m.stage.toUpperCase()} ({m.status})
          </Text>
          {m.megger_test_mohm != null && (
            <Text style={styles.sub}>Megger: {m.megger_test_mohm} MΩ</Text>
          )}
        </TouchableOpacity>
      ))}

      <View style={styles.card}>
        <Text style={styles.label}>Log Megger Insulation Resistance (MΩ)</Text>
        <TextInput value={megger} onChangeText={setMegger} keyboardType="numeric" style={styles.input} placeholder="e.g., 52.4" />
        <TouchableOpacity style={styles.saveBtn} onPress={saveMeggerResult}>
          <Text style={styles.saveText}>Save Test Result</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  heading: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  card: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', gap: 6 },
  stageText: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  sub: { fontSize: 12, color: '#64748B' },
  label: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 15 },
  saveBtn: { backgroundColor: '#0F172A', padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  saveText: { color: '#FFF', fontWeight: '700' },
});
