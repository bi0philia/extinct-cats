# 사라진 고양이들 (extinct-cats)

멸종한 고양이과의 몸은 그들이 살던 땅의 자연물(갈대·눈·흙·돌)로 이루어진 입자 군집이고, 바람에 풀려 가는 중입니다.

- **숨을 불면** 입자가 흩어집니다 (마이크, 소음 스펙트럼으로 숨과 음성을 구분)
- **이름을 부르면** 입자가 모여 저폴리 몸이 됩니다 (Web Speech API `ko-KR`, 자모 단위 유사도 매칭)
- **쓰다듬으면** 부위(머리·몸·꼬리)별로 반응하고 가르랑거립니다 (터치 / Android 진동)

현재 v0: 카스피호랑이 1종. 나머지 11종은 이름만 인식하고 입자 상태로 남습니다.

## Running locally

This is a static site. From this directory run:

```bash
python -m http.server 8000
```

Open `http://localhost:8000` (microphone access requires HTTPS or localhost).

See `PROJECT_BRIEF.md` for the full concept, interaction principles, known risks and next steps; see `RESUME.md` for the short handoff to a future session.
