# Kurente Labs (Expo React Native + Supabase + ESP32 MQTT)

Unified electrical services mobile app for homeowners/clients and licensed electricians, covering:
1. **Blueprint & BOQ Quote** (`app/estimate.tsx`)
2. **Fault Report & Verified Dispatch** (`app/fault.tsx`)
3. **IoT Panelboard Monitor** (`app/monitor.tsx`)
4. **Compliance, Rough-in Logs & Megger Results** (`app/milestones.tsx`)

## Quick Start
```bash
npm install
npx expo install expo-router react-native-svg react-native-safe-area-context expo-print expo-sharing expo-image-picker @supabase/supabase-js
cp .env.example .env
npx expo start
```

## Database Setup
1. Open Supabase SQL Editor and run `supabase/schema.sql`.
2. In **Database → Replication**, enable Realtime for `fault_tickets`, `iot_readings`, and `iot_alerts`.
3. Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`.

## Hardware (Optional — Module #3 Only)
Flash `hardware/esp32_panel_monitor.ino` to an ESP32 board wired to a CT clamp (SCT-013-030) and DS18B20 temperature sensor.
