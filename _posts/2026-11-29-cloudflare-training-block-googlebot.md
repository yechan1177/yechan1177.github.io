---
title: "AI 학습 봇만 막았는데 구글봇이 8일 동안 403을 받았어요"
description: "Cloudflare 의 AI 크롤러 정책에서 Training 을 Block 으로 뒀더니 검증된 Googlebot·bingbot 까지 막혔어요. 서치콘솔 테스트가 통과로 나와 늦게 알아챈 이유와, 어디서 찾고 어떻게 풀었는지 적었습니다."
date: 2026-11-29 05:20:00 +0900
tags: [Cloudflare, SEO, 구글 서치콘솔, robots.txt]
image: /assets/img/cloudflare-training-block-googlebot/term.png
---

서치콘솔에서 실제 URL 테스트를 돌리면 통과가 떴어요. 그런데 같은 사이트의 사이트맵은 며칠째 가져올 수 없음이었고, 첫 화면도 색인이 안 됐습니다.

원인은 Cloudflare 설정 화면에 있는 칸 하나였어요. 코드는 한 줄도 안 고쳤고요.

## 학습 봇만 막는 칸인 줄 알았어요

chanstool.com 은 Cloudflare 를 앞에 두고 있어요. Security 설정의 봇 항목에 AI Crawler and Agent access policies 라는 곳이 있고, 여기에 Search, Training, Agents 세 칸이 있습니다.

저희는 Training 을 Block 으로 뒀어요. 이름만 보면 AI 학습용으로 긁어 가는 봇만 막을 것 같잖아요. 검색은 Search 칸이 따로 있으니까 괜찮겠지 했어요.

감사 로그를 보니 11월 8일 0시 52분에 Cloudflare 가 규칙 세트를 하나 만들어 뒀더라고요. 안에 든 규칙 이름은 Block AI training crawlers 였어요.

## Events 화면에 다 남아 있었어요

나중에 Security > Analytics > Events 에서 30일치를 뽑아 봤어요. 아래 숫자는 같은 영역의 하위 도메인까지 합친 거예요. User-Agent 에 Googlebot 이 든 차단이 147건이었고, 그중 145건은 Cloudflare 가 검색 엔진 크롤러로 검증한 진짜 구글봇이었어요(AS15169, Google LLC). bingbot 도 201건 막혔습니다. 막은 규칙은 거의 전부 Block AI training crawlers 였고요.

구글봇이 막힌 날짜별 건수예요.

| 날짜 | 11/8 | 11/9 | 11/10 | 11/11 | 11/12 | 11/13 | 11/14 | 11/15 | 11/16 |
|---|---|---|---|---|---|---|---|---|---|
| 건수 | 19 | 4 | 25 | 16 | 21 | 24 | 15 | 10 | 13 |

11월 16일은 새벽 3시 54분까지만 센 거예요. 막힌 주소 중에 /sitemap.xml 이 10건, 첫 화면 / 이 39건이었어요. 사이트맵이 가져올 수 없음으로 뜬 게 이것 때문이었어요.

## 늦게 알아챈 이유가 두 개 있어요

하나는 서치콘솔이에요. 실제 URL 테스트를 돌리면 구글봇이 아니라 Google-InspectionTool 이 와요. 같은 30일 동안 이 봇은 한 번도 안 막혔어요. 그러니 테스트는 통과로 나오고, 저희는 페이지 쪽은 문제없다고 믿었습니다.

다른 하나는 제 PC 에서 흉내 내 본 결과예요. 구글봇 User-Agent 를 붙여 curl 을 보내면 200 이 와요. 오늘 다시 돌려 봤습니다.

![구글봇 User-Agent 로 chanstool.com 에 curl 을 보낸 결과와 robots.txt 확인](/assets/img/cloudflare-training-block-googlebot/term.png)
*11월 28일 오후 2시 33분에 Git Bash 에서 실제로 돌린 출력을 글자 그대로 그림으로 옮겼어요.*

지금은 정책을 풀어 둔 상태라 200 이 나오는 게 당연하긴 해요. 그런데 Events 기록을 보면 막혔던 기간에도 이렇게 확인했으면 똑같이 속았을 거예요. 규칙은 User-Agent 글자가 아니라 Cloudflare 가 검증한 봇에 걸렸어요. 검증 안 된 IP 에서 Googlebot 이라고 적고 온 요청 2건은 워드프레스 공격 경로를 막는 다른 규칙에 걸렸고요. 제 PC 에서 아무리 흉내 내도 이 규칙은 재현이 안 돼요.

## 칸 하나 바꾸니 끝났어요

11월 16일 새벽 4시쯤 Training 을 Allow 로 바꿨어요. 감사 로그에는 4시 3분에 그 규칙 세트가 지워졌다고 남았고, 그날 새벽 4시 36분에 다시 봤을 때까지 Block AI training crawlers 이벤트는 더 안 나왔어요. 같은 계정의 다른 사이트 사이트맵을 바로 다시 제출했더니 상태가 성공으로 바뀌었습니다.

chanstool.com 사이트맵이 성공으로 바뀐 날은 이 글을 쓰면서 다시 확인하지 못했어요. 8일 동안 놓친 색인이 얼마나 돌아왔는지도 아직 숫자로 못 봤고요.

학습 봇을 막고 싶은 마음은 그대로라서 robots.txt 쪽으로 옮겼어요. 위 그림처럼 User-agent 줄이 20개인데, 마지막 `User-agent: *` 하나만 빼면 전부 GPTBot, ClaudeBot, Google-Extended 같은 학습·수집 봇 이름이에요. robots.txt 는 지키는 봇만 지키는 약속이라 빈틈은 있어요. 대신 검색 엔진이 같이 막힐 일은 없어요.

## 저희가 정한 순서

- 서치콘솔에 403 이나 사이트맵 가져올 수 없음이 뜨면 코드보다 Cloudflare Security > Events 를 먼저 열어요. User-Agent 에 Googlebot 을 넣고 막은 규칙 이름을 봐요.
- 실제 URL 테스트 통과는 구글봇이 들어온다는 증거로 안 써요. 도는 봇이 달라요.
- curl 로 User-Agent 만 바꿔서 확인한 200 도 마찬가지예요.
- AI Crawler 정책의 Training 은 Allow 로 두고, 막고 싶은 학습 봇은 robots.txt 에 이름을 적어요.

지금 쓰고 있는 robots.txt 는 [chanstool.com/robots.txt](https://chanstool.com/robots.txt) 에서 그대로 볼 수 있어요.
