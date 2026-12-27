#include <WiFi.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>

const char* WIFI_SSID = "YOUR_WIFI";
const char* WIFI_PASS = "YOUR_PASSWORD";
const char* MQTT_BROKER = "broker.hivemq.com";
const int MQTT_PORT = 1883;
const char* MQTT_TOPIC = "kurentelabs/ESP32-01/telemetry";

#define CT_PIN 34
#define ONE_WIRE_BUS 4

WiFiClient espClient;
PubSubClient client(espClient);
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

void setup() {
  Serial.begin(115200);
  sensors.begin();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  client.setServer(MQTT_BROKER, MQTT_PORT);
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect("ESP32-KurenteLabs-01")) break;
    delay(2000);
  }
}

void loop() {
  if (!client.connected()) reconnect();
  client.loop();

  sensors.requestTemperatures();
  float tempC = sensors.getTempCByIndex(0);

  int raw = analogRead(CT_PIN);
  float amps = (raw / 4095.0) * 30.0;
  float voltage = 230.0;
  float watts = voltage * amps;

  char payload[160];
  snprintf(payload, sizeof(payload),
    "{\"device_uid\":\"ESP32-01\",\"voltage\":%.1f,\"current_amps\":%.2f,\"watts\":%.1f,\"panel_temp_c\":%.1f}",
    voltage, amps, watts, tempC
  );

  client.publish(MQTT_TOPIC, payload);
  delay(5000);
}
