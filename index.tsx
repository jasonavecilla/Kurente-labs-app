import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Link } from 'expo-router';

const MODULES = [
  { href: '/estimate', title: '1. Blueprint & BOQ Quote', desc: 'Pin outlets on floor plan, auto-size wire & export PDF' },
  { href: '/fault', title: '2. Fault Report & Dispatch', desc: 'Guided pre-diagnosis wizard & verified technician tickets' },
  { href: '/monitor', title: '3. IoT Panelboard Monitor', desc: 'Live voltage, amps, temperature & overload alerts' },
  { href: '/milestones', title: '4. Compliance & Milestones', desc: 'Rough-in conduit photos, Megger logs & stage sign-off' },
] as const;

export default function HomeScreen() {
  const [role, setRole] = useState<'client' | 'electrician'>('client');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Kurente Labs</Text>
      <Text style={styles.sub}>Unified workspace for homeowners & licensed electricians</Text>

      <View style={styles.roleRow}>
        {(['client', 'electrician'] as const).map((r) => (
          <TouchableOpacity
            key={r}
            onPress={() => setRole(r)}
            style={[styles.roleBtn, role === r && styles.roleBtnActive]}
          >
            <Text style={[styles.roleText, role === r && styles.roleTextActive]}>
              {r === 'client' ? 'Homeowner / Client' : 'Electrician Mode'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {MODULES.map((m) => (
        <Link key={m.href} href={{ pathname: m.href, params: { role } }} asChild>
          <TouchableOpacity style={styles.card}>
            <Text style={styles.cardTitle}>{m.title}</Text>
            <Text style={styles.cardDesc}>{m.desc}</Text>
            <Text style={styles.cardCta}>
              Open as {role === 'client' ? 'Client' : 'Electrician'} →
            </Text>
          </TouchableOpacity>
        </Link>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  heading: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 14, color: '#475569', marginBottom: 8 },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  roleBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#E2E8F0', alignItems: 'center' },
  roleBtnActive: { backgroundColor: '#0F172A' },
  roleText: { fontWeight: '600', color: '#334155' },
  roleTextActive: { color: '#FFFFFF' },
  card: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#475569', marginBottom: 10 },
  cardCta: { fontSize: 13, fontWeight: '600', color: '#2563EB' },
});
