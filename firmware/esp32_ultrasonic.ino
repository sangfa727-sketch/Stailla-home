// Stailla Car360 — ESP32 ultrasonic firmware (Slice 4)
// 8x HC-SR04 (or waterproof JSN-SR04T for a real car bumper).
// Sends one JSON line per sweep over USB serial at 115200 baud:
//   {"frontLeft":1.20,"front":2.00,...,"left":null}
// null = no echo within range. The player reads this via Web Serial.
//
// Wiring (TRIG/ECHO pairs) — change to your board:
//   frontLeft 13/12, front 14/27, frontRight 26/25, right 33/32,
//   rearRight 15/2,  rear 4/16,   rearLeft 17/5,    left 18/19
// HC-SR04 ECHO is 5V — use a voltage divider into the ESP32 (3.3V) pins.
// JSN-SR04T in UART mode is a different protocol; this sketch is pulse mode.

struct Sensor { const char* name; int trig; int echo; };
Sensor sensors[8] = {
  {"frontLeft", 13, 12}, {"front", 14, 27}, {"frontRight", 26, 25},
  {"right", 33, 32}, {"rearRight", 15, 2}, {"rear", 4, 16},
  {"rearLeft", 17, 5}, {"left", 18, 19},
};

float readMetres(const Sensor& s) {
  digitalWrite(s.trig, LOW);  delayMicroseconds(2);
  digitalWrite(s.trig, HIGH); delayMicroseconds(10);
  digitalWrite(s.trig, LOW);
  long us = pulseIn(s.echo, HIGH, 30000); // ~5m timeout
  if (us == 0) return -1;
  float m = us * 0.000343f / 2.0f;        // speed of sound ~343 m/s
  if (m < 0.02f || m > 4.0f) return -1;
  return m;
}

void setup() {
  Serial.begin(115200);
  for (auto& s : sensors) { pinMode(s.trig, OUTPUT); pinMode(s.echo, INPUT); }
}

void loop() {
  Serial.print("{");
  for (int i = 0; i < 8; i++) {
    float m = readMetres(sensors[i]);
    if (i) Serial.print(",");
    Serial.printf("\"%s\":", sensors[i].name);
    if (m < 0) Serial.print("null");
    else Serial.printf("%.2f", m);
    delay(15); // let echoes die down before firing the next sensor
  }
  Serial.println("}");
  delay(50); // ~8 sweeps/sec
}
