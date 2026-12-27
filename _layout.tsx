import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0F172A' },
        headerTintColor: '#F8FAFC',
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: '#F1F5F9' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Kurente Labs' }} />
      <Stack.Screen name="estimate" options={{ title: 'Blueprint & BOQ' }} />
      <Stack.Screen name="fault" options={{ title: 'Fault Dispatch' }} />
      <Stack.Screen name="monitor" options={{ title: 'IoT Panel Monitor' }} />
      <Stack.Screen name="milestones" options={{ title: 'Compliance & Logs' }} />
    </Stack>
  );
}
