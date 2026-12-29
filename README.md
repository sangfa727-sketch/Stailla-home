# Stailla Car360

ကားပတ်လည် **360° surround-view camera player** — ရှေ့/နောက်/ဘယ်/ညာ fisheye
camera ၄ လုံးကနေ အပေါ်စီး bird view ဖန်တီးပြီး အတားအဆီး အကွာအဝေးနဲ့တကွ
Android head unit မှာ ပြသဖို့ ရည်ရွယ်ထားတဲ့ project။

> Repo မှတ်ချက်: ဒီ repo က အရင်က `Stailla-home` (အလွတ်) ဖြစ်ပြီး
> 2026-12-29 မှာ Car360 အတွက် သုံးဖို့ ဆုံးဖြတ်ခဲ့တယ်။ နာမည်ကို
> `Stailla-Car360` လို့ ပြောင်းရန် ကျန်သေးတယ် (Settings → General → Rename)။

## အခုအခြေအနေ — Slice 6 (Realistic rendering)

ကားအရုပ် 2D အစား အသေးစိတ်ကား (metallic body၊ glasshouse၊ sunroof၊
မှန်၊ မီး၊ ဘီး၊ တံခါး) + asphalt မြေပြင် parking bay + လမ်းမြင်ကွင်း
(အဆောက်အအုံ၊ သစ်ပင်၊ လမ်းအမှတ်အသား၊ ရှေ့ကား) ရေးဆွဲပြတယ်
(`render.js`)။ ကားအမျိုးအစား Sedan/SUV/Pickup/Van + အရောင် ရွေးလို့ရ၊
ကိုယ့်ကား အပေါ်စီးပုံ တင်ရင် bird view မှာ အဲဒီပုံအစစ် ပေါ်တယ်။
Camera အစစ်ချိတ်ရင် မြင်ကွင်းက camera feed ကပဲ လာတယ် — ဒီ scene က
camera မရှိချိန် simulator အတွက်ပါ။

## Slice 4 (Ultrasonic အကွာအဝေး)

ESP32 + HC-SR04/JSN-SR04T ၈ လုံး firmware (`firmware/esp32_ultrasonic.ino`)
က JSON line ပို့တယ်၊ player က Web Serial နဲ့ ဖတ်ပြီး zone ၈ ခုရဲ့
အကွာအဝေးအစစ်ကို simulation အစား ပြတယ်။ Median-of-3 smoothing,
1.5s stale ဖြစ်ရင် simulation ပြန်သုံး၊ နီးလေ မြန်လေ parking beep
(0.3m အောက် ဆက်တိုက်) ပါတယ်။ Web Serial က desktop Chrome မှာရတယ် —
Android head unit အတွက် native slice လိုမယ်။ Demo sensor ခလုတ်နဲ့
hardware မရှိဘဲ စမ်းလို့ရတယ်။

## Slice 3 (Calibration + Stitching)

Camera feed ကို homography နဲ့ မြေပြင်ပေါ် warp လုပ်ပြီး bird view မှာ
ချုပ်ပြတယ် (`stitch.js`)။ Calibration: camera view မှာ မြေပြင်အမှတ်
၄ ခု နှိပ်ချ၊ localStorage မှာ သိမ်း၊ slot တိုင်းအတွက် သီးသန့်။
သတိ: fisheye distortion မဖြုတ်ရသေးဘူး — kit အစစ်တွေက undistort
အရင်လုပ်တယ်။ မြေပြင် ညီတယ်လို့ ယူဆထားတယ်။

## Slice 2 (Camera အစစ်)

Browser `getUserMedia` နဲ့ camera အစစ် ချိတ်လို့ရပြီ (built-in / USB UVC):
slot ၄ ခု (ရှေ့/နောက်/ဘယ်/ညာ) သတ်မှတ်၊ device ရွေး၊ live feed က
simulated view အစား ပေါ်၊ thumbnail ၄ ခု၊ Record (webm download)၊
Snapshot (PNG download) ပါတယ်။ HTTPS/localhost လိုတယ်။ Android head unit
WebView က USB camera ကို မမြင်ရင် native Kotlin slice လိုမယ်။

## Slice 1 (Simulator)

- အပေါ်စီး 360° bird view (ကား + ပတ်လည် zone ၈ ခု + အကွာအဝေး label)
- ရှေ့ / နောက် / ဘယ် / ညာ camera view ပြောင်းကြည့်လို့ရ
- Gear R ထည့်ရင် နောက် view အလိုအလျောက် ပြောင်း (safety rule)
- Steering slider နဲ့ trajectory လမ်းကြောင်း ကွေးပုံ
- အတားအဆီး အကွာအဝေး warning အဆင့် ၄ ဆင့် (simulation data)

ဖွင့်ရန်: `index.html` ကို browser မှာ ဖွင့်ပါ။ Test: `node tests/logic.test.js`

## အမှန်တရား (မဖုံးကွယ်ရန်)

- 360 view အစစ်အတွက် fisheye camera ၄ လုံး + calibration + stitching လိုတယ်
- အကွာအဝေး အတိအကျအတွက် ultrasonic/radar sensor လိုတယ် —
  camera ပုံကနေချည်း တိုင်းတာ ယုံကြည်လို့ မရဘူး
- Android head unit မှာ camera ၄ လုံးလုံး input လက်ခံနိုင်တဲ့ hardware လိုတယ်
- ဒါက ဘေးကင်းရေး စနစ်မို့ latency နဲ့ fail-safe က အရေးအကြီးဆုံးပဲ

## နောက်အဆင့်များ

1. ~~Slice 2 — USB camera feed + recording~~ (ပြီး)
2. ~~Slice 3 — calibration + bird-view stitching~~ (ပြီး၊ fisheye undistort ကျန်)
3. **Slice 4** — ultrasonic sensor + အကွာအဝေး အစစ် + warning အသံ
4. **Slice 5** — Android head unit app (Kotlin) + reverse/steering signal
5. **Slice 6** — ကားအစစ်မှာ တပ်ဆင် စမ်းသပ် + calibration tool မြန်မာလို

အသေးစိတ်: [docs/ROADMAP.md](docs/ROADMAP.md)
