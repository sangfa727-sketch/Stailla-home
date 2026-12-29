# Stailla Car360 — တပ်ဆင်မှု Blueprint

ကျွန်တော်တို့ နည်းလမ်း: **USB fisheye camera ၄ လုံး + Android head unit (web player) +
ESP32 ultrasonic အကွာအဝေး + နောက်ဆုတ်မီး ကြိုး signal**။
CANBUS / System Intent ကို မမှီခိုဘူး — ကားမော်ဒယ်တိုင်းမှာ အလုပ်လုပ်အောင် ဒီဇိုင်းဆွဲထားတယ်။
ADB က တင်စမ်း/ပြဿနာရှာဖို့ပဲ၊ နေ့တိုင်းသုံးဖို့ မဟုတ်ဘူး။

Player: https://sangfa727-sketch.github.io/Stailla-home/

---

## ၁။ ပစ္စည်းစာရင်း (BOM)

| ပစ္စည်း | အရေအတွက် | မှတ်ချက် |
|---|---|---|
| 180° USB fisheye camera (UVC) | 4 | ရှေ့/နောက်/ဘယ်/ညာ။ AHD camera မသုံးရ (USB မဟုတ်) |
| Android head unit 9" | 1 | USB camera အနည်းဆုံး 2 လုံး မြင်မမြင် အရင်စမ်း |
| Powered USB hub | 1 | Camera 4 လုံးရဲ့ power အတွက် |
| ESP32 DevKit | 1 | Ultrasonic + reverse signal |
| JSN-SR04T waterproof ultrasonic | 8 | ရှေ့ 3၊ နောက် 3၊ ဘယ် 1၊ ညာ 1 |
| 12V→5V buck converter + fuse | 1 set | ACC line ကနေ ယူ |
| Resistor 1kΩ + 2kΩ | 8 set | ECHO 5V→3.3V divider |
| Optocoupler / resistor divider | 1 | နောက်ဆုတ်မီး 12V signal အတွက် |
| Calibration cloth / tape အမှတ် | 1 | မြေပြင်အမှတ် ချဖို့ |
| ကြိုး၊ connector၊ sealant၊ cable tie | — | ရေလုံအောင် |

ကုန်ကျစရိတ် အသေးစိတ်: `docs/HARDWARE.md` (Tier B ~$290–530)

---

## ၂။ စနစ်ပုံ (System Diagram)

```
                    [ရှေ့ camera]──┐
 [ဘယ် camera]──────┐            │
                    ▼            ▼
              ┌──────────────────────┐      ┌─────────────────┐
              │   Powered USB Hub    │─────▶│ Android Head    │
              └──────────────────────┘      │ Unit (Player)   │
 [ညာ camera]──────┐            ▲          │  - bird view    │
                    │            │          │  - split view   │
                    [နောက် camera]┘          │  - AI detection │
                                            │  - beep warning │
              ┌──────────────────────┐      └────────▲────────┘
              │        ESP32         │   USB Serial  │
              │  ultrasonic 8 လုံး    │───────────────┘
              │  reverse signal ဖတ်  │  (JSON line)
              └──────▲────────▲──────┘
                     │        │
        [JSN-SR04T x8]   [နောက်ဆုတ်မီး 12V]
                              (optocoupler ခံ)

 Power: ကား ACC 12V ── fuse ── buck 5V ── hub + ESP32
        Head unit က သူ့မူရင်း ကြိုးနဲ့
```

---

## ၃။ တပ်ဆင်ပုံ အဆင့်ဆင့်

### အဆင့် 0 — Bench test (ကားပေါ် မတပ်ခင် မဖြစ်မနေ)
1. Head unit ကို စားပွဲပေါ်မှာ power ပေး၊ player link ဖွင့်
2. USB camera 1 လုံး ချိတ် → LIVE ပေါ်မပေါ် စစ်
3. Camera 2 လုံး၊ ပြီးရင် 4 လုံး တစ်ပြိုင်တည်း ချိတ် → slot 4 ခုလုံး feed ရမရ စစ်
   - **မရရင် ဒီမှာရပ်** — native Android app (Slice 5) လိုမယ်၊ hardware ထပ်မဝယ်နဲ့
4. ESP32 firmware (`firmware/esp32_ultrasonic.ino`) တင်၊ sensor 1 လုံးနဲ့ အကွာအဝေး စစ်

### အဆင့် 1 — Camera တပ်ခြင်း
- **ရှေ့**: ရှေ့ grille / logo အောက်၊ မြေပြင်ကို 45° ခန့် စောင်းချ
- **နောက်**: နောက် license plate အပေါ် / trunk handle နား
- **ဘယ်/ညာ**: ဘေး mirror အောက်၊ မြေပြင်ကို တည့်တည့် ချ
- Camera အားလုံး မြေပြင်နဲ့ ကားကိုယ်ထည် အစွန်းကို မြင်ရရမယ်
- ကြိုးတွေကို ကားကိုယ်ထည် အပေါက်တွေကနေ ဖြတ်၊ sealant နဲ့ ရေလုံအောင် ပိတ်
- **အရေးကြီး**: camera နေရာ/ထောင့် နောက်မှ ရွှေ့ရင် calibration ပြန်လုပ်ရမယ် —
  ခိုင်ခိုင်မာမာ တပ်ပြီးမှ calibration လုပ်

### အဆင့် 2 — Ultrasonic sensor တပ်ခြင်း
- ရှေ့ bumper 3 လုံး (ဘယ်/အလယ်/ညာ)၊ နောက် bumper 3 လုံး၊ ဘေး 1 လုံးစီ
- မြေပြင်ကနေ 45–60cm အမြင့်၊ အပေါက်ဖောက်ပြီး ထည့် (JSN-SR04T က bumper အပေါက် အရွယ်နဲ့ လာတယ်)
- ESP32 pin ဆက်ပုံ: firmware file ထဲမှာ ရေးထားပြီး
  (frontLeft 13/12, front 14/27, frontRight 26/25, right 33/32,
   rearRight 15/2, rear 4/16, rearLeft 17/5, left 18/19)
- ECHO ကြိုးတိုင်းမှာ 1kΩ/2kΩ divider ခံ (5V → 3.3V၊ မခံရင် ESP32 ပျက်မယ်)

### အဆင့် 3 — Reverse signal ကြိုး
- နောက်ဆုတ်မီး ကြိုး (R gear ထည့်မှ 12V လာတဲ့ကြိုး) ကို ရှာ
- Optocoupler (သို့) resistor divider ခံပြီး ESP32 GPIO တစ်ခု ဝင်
- ESP32 က JSON ထဲမှာ `"reverse": true/false` ထည့်ပို့ → player က split view အလိုအလျောက် ပြောင်း
  (firmware/player ဘက်မှာ ဒီ field ထည့်ဖို့ ကျန်သေးတယ် — တပ်ဆင်ချိန်မှာ ထည့်မယ်)

### အဆင့် 4 — Power ကြိုး
- ACC line (သော့ဖွင့်မှ လာတဲ့ 12V) ကနေ fuse ခံပြီး ယူ
- Buck converter 12V→5V → powered hub + ESP32
- Battery တိုက်ရိုက် မယူနဲ့ — ကားရပ်ထားရင် battery ကုန်မယ်
- Ground ကို ကားကိုယ်ထည် သံထည်မှာ ခိုင်အောင် ဆက်

### အဆင့် 5 — Calibration (အရေးအကြီးဆုံး အဆင့်)
1. ကားကို မြေပြင် ညီတဲ့နေရာမှာ ရပ်၊ steering တည့်ထား
2. Calibration cloth ကို ကားပတ်လည် ခင်း (သို့) tape နဲ့ အမှတ် 4 ခုစီ ချ —
   camera တစ်ခုချင်းရဲ့ မြင်ကွင်းထဲမှာ အမှတ် 4 ခု ပေါ်ရမယ်
3. Player မှာ slot ရွေး → 🎯 Calibration → အမှတ် 4 ခုကို အစဉ်လိုက် နှိပ်
   (ဘယ်အပေါ် → ညာအပေါ် → ညာအောက် → ဘယ်အောက်)
4. Fisheye k slider ကို လမ်းမျဉ်းတွေ ဖြောင့်တဲ့အထိ ညှိ
5. Slot 4 ခုလုံး လုပ်ပြီး bird view မှာ ဆက်ကြောင်း ညီမညီ စစ်
6. အမှတ်တွေက player မှာ သိမ်းထားပြီး — နောက်တစ်ခါ ဖွင့်ရင် အသင့်ပဲ

### အဆင့် 6 — စမ်းသပ်စစ်ဆေးမှု (Checklist)
- [ ] Camera 4 လုံးလုံး LIVE၊ bird view ဆက်ကြောင်း ညီတယ်
- [ ] R gear ထည့်ရင် split view အလိုအလျောက် ပြောင်းတယ်
- [ ] Sensor အကွာအဝေး လက်တွေ့နဲ့ ကိုက်တယ် (ပေတံနဲ့ တိုင်းစစ်)
- [ ] Beep အသံ နီးလာလေ မြန်လေ
- [ ] AI detection လူ/ကား label ပေါ်တယ်
- [ ] Camera ကြိုး ဖြုတ်ကြည့် — watchdog သတိပေးချက် ပေါ်တယ်
- [ ] ညဘက် စမ်း — camera night မြင်ကွင်း လုံလောက်မလား
- [ ] မိုးရွာချိန် / ကားဆေးပြီး ရေဝင်မဝင် စစ်
- [ ] ကားမောင်းစမ်း — တုန်ခါမှုမှာ camera ထောင့် မရွေ့ဘူး

---

## ၄။ ဘေးကင်းရေး မှတ်ချက်

- ဒီစနစ်က **အကူအညီ** ပဲ — မှန်ကြည့်တာ၊ ကိုယ်တိုင်ကြည့်တာကို အစားမထိုးဘူး
- Bird view မှာ လူ/နံရံလို အမြင့်ရှိတဲ့ အရာတွေ ဆွဲဆန့်ပြီး ပေါ်တယ် (OEM တွေမှာလည်း ဒီလိုပဲ)
- AI detection က ညဘက်/မိုးမှာ မှားနိုင်တယ် — ဆုံးဖြတ်ချက်ကို ဒီတစ်ခုတည်းနဲ့ မချနဲ့
- ကြိုးတွေ airbag / steering column နား မဖြတ်နဲ့
- Battery terminal ဖြုတ်ပြီးမှ လျှပ်စစ်ကြိုး ဆက်

## ၅။ ကျန်သေးတဲ့ software အပိုင်းများ

- Reverse signal field (ESP32 → player) ချိတ်ဖို့
- WebGL warp (camera 4 လုံး fps အတွက်)
- Auto calibration cloth detection
- Native Android app (head unit က USB camera 4 လုံး မမြင်ရင်)
- Steering angle (CANBUS decoder (သို့) angle sensor — နောက်ဆုံးအဆင့်)
