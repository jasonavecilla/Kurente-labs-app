import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { useActiveProperty } from '../lib/useProperty';

const SYMPTOMS = ['Breaker keeps tripping', 'Sparking outlet', 'Warm panelboard', 'Flickering lights', 'Burning smell'];

export default function FaultScreen() {
  const { propertyId, userId } = useActiveProperty();
  const [scope, setScope] = useState('one_room');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [tickets, setTickets] = useState<any[]>([]);

  const loadTickets = async () => {
    if (!propertyId) return;
    const { data } = await supabase
      .from('fault_tickets')
      .select('id, scope, urgency, status, description, created_at')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: false })
      .limit(5);
    if (data) setTickets(data);
  };

  useEffect(() => {
    loadTickets();
    if (!propertyId) return;

    const channel = supabase
      .channel('fault-tickets-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fault_tickets', filter: `property_id=eq.${propertyId}` },
        () => loadTickets()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [propertyId]);

  const toggleSymptom = (s: string) => {
    setSelectedSymptoms((prev) => (prev.includes(s) ? prev.filter((i) => i !== s) : [...prev, s]));
  };

  const isEmergency = selectedSymptoms.includes('Sparking outlet') || selectedSymptoms.includes('Burning smell');

  const submitTicket = async () => {
    if (!propertyId || !userId) return Alert.alert('Sign in required', 'No active property found.');
    const { error } = await supabase.from('fault_tickets').insert({
      property_id: propertyId,
      client_id: userId,
      scope,
      urgency: isEmergency ? 'emergency' : 'standard',
      symptoms: selectedSymptoms,
      description: notes,
    });

    if (error) return Alert.alert('Error', error.message);
    setSelectedSymptoms([]);
    setNotes('');
    Alert.alert('Dispatched', 'Ticket saved and broadcast to nearby electricians.');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Scope</Text>
      <View style={styles.row}>
        {[
          { key: 'single_outlet', label: 'Single Outlet' },
          { key: 'one_room', label: 'One Room' },
          { key: 'whole_house', label: 'Whole House' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            onPress={() => setScope(item.key)}
            style={[styles.pill, scope === item.key && styles.pillActive]}
          >
            <Text style={[styles.pillText, scope === item.key && { color: '#FFF' }]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {SYMPTOMS.map((s) => (
        <TouchableOpacity
          key={s}
          onPress={() => toggleSymptom(s)}
          style={[styles.symptom, selectedSymptoms.includes(s) && styles.symptomActive]}
        >
          <Text>{selectedSymptoms.includes(s) ? '☑' : '☐'}  {s}</Text>
        </TouchableOpacity>
      ))}

      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="Breaker rating / extra details"
        style={styles.input}
        multiline
      />

      <TouchableOpacity style={styles.btn} onPress={submitTicket}>
        <Text style={styles.btnText}>Dispatch Verified Electrician</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Recent Tickets (Live)</Text>
      {tickets.map((t) => (
        <View key={t.id} style={styles.ticketCard}>
          <Text style={styles.ticketTitle}>{t.urgency.toUpperCase()} • {t.status}</Text>
          <Text style={styles.ticketSub}>{t.description || t.scope}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 6 },
  row: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: '#E2E8F0', alignItems: 'center' },
  pillActive: { backgroundColor: '#0F172A' },
  pillText: { fontWeight: '600', color: '#334155', fontSize: 12 },
  symptom: { padding: 12, borderRadius: 10, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0' },
  symptomActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  input: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', minHeight: 64 },
  btn: { backgroundColor: '#2563EB', padding: 14, borderRadius: 12, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  ticketCard: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  ticketTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  ticketSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
});
