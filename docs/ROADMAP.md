# Car360 Roadmap

## Hardware လိုအပ်ချက် (အစစ်တပ်ရန်)

| အပိုင်း | လိုအပ်ချက် | မှတ်ချက် |
|---|---|---|
| Camera | Fisheye 180°+ × 4 | ရှေ့ grille၊ နောက်၊ မှန် ဘယ်/ညာ |
| Processor | Android head unit / mini PC | camera 4-ch input လက်ခံနိုင်ရမယ် |
| Distance sensor | Ultrasonic × 8 (သို့) radar | camera တစ်ခုတည်းနဲ့ အကွာအဝေး မတိုင်းရ |
| Car signal | Reverse light / CAN / steering angle | R ထည့်ရင် view အလိုအလျောက်ပြောင်း |
| Power | ACC + fuse + voltage protection | ကား battery ကာကွယ်ရန် |

## စီးပွားရေး မှတ်ချက်

- တရုတ် 360 kit တွေက hardware အစုံ ဈေးချိုတယ် — hardware ကိုယ်တိုင်
  ထုတ်တာထက် **တပ်ဆင်ခြင်း + calibration + မြန်မာလို UI/service** က
  တွက်ခြေပိုကိုက်ဖို့ များတယ်
- ဖောက်သည်: ကားပိုင်ရှင်၊ ကား accessories ဆိုင်၊ garage
- ဘေးကင်းရေး စနစ်မို့ အာမခံ/တာဝန်ယူမှု ကိစ္စ ကြိုစဉ်းစားရမယ်

## Slice များ

1. Simulator (ပြီး) — bird view၊ view switching၊ gear rule၊ trajectory၊ warning
2. USB camera ၁ လုံး feed + recording
3. Camera ၄ လုံး calibration + stitching (OpenCV)
4. Ultrasonic အကွာအဝေး အစစ် + အသံ warning
5. Android app (Kotlin) + car signal
6. ကားအစစ် တပ်ဆင် စမ်းသပ်
