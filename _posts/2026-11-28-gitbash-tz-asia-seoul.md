---
title: "Git Bash에서 TZ=Asia/Seoul 을 줬더니 9시간 전 시각이 나왔어요"
description: "윈도우 Git Bash 의 date 는 Asia/Seoul 같은 지역 이름을 모르는데도 오류를 내지 않아요. 같은 PC 에서 다시 돌려 본 결과와 대신 쓰는 방법 두 가지를 적었습니다."
date: 2026-11-28 07:00:00 +0900
tags: [Git Bash, 셸 스크립트, 윈도우]
image: /assets/img/gitbash-tz-asia-seoul/term.png
---

토요일 오후 3시 26분이었는데, 스크립트는 지금이 06시라고 답했어요.

밤 11시가 넘으면 시작하는 작업이 하나 있어서 조건을 이렇게 걸어 뒀거든요.

```bash
h=$(TZ=Asia/Seoul date +%H)
if [ "$h" -ge 23 ]; then
  # 밤 작업 시작
fi
```

리눅스에서는 잘 되는 꼴이라 의심을 안 했어요. 그런데 윈도우 PC 의 Git Bash 에서 `h` 를 찍어 보니 06 이 나왔습니다. 15에서 9를 빼면 6이니까 한국 시각 자리에 UTC 가 들어온 거예요. 모르고 뒀으면 이 작업은 밤 11시를 그냥 지나치고 다음 날 아침 8시에 시작했을 거예요. UTC 23시가 한국에서는 아침 8시니까요.

## 같은 PC 에서 다시 돌려 봤어요

11월 28일 아침 8시 8분에 다시 실행한 결과예요.

![Git Bash 에서 TZ 값을 바꿔 가며 date 를 실행한 결과](/assets/img/gitbash-tz-asia-seoul/term.png)
*실행 결과를 글자 그대로 옮긴 그림이에요. 아래 코드 블록과 같은 내용입니다.*

```console
$ date '+%Y-%m-%d %H:%M %Z'
2026-11-28 08:08
$ TZ=Asia/Seoul date '+%Y-%m-%d %H:%M %Z'
2026-11-27 23:08 GMT
$ TZ=America/New_York date '+%Y-%m-%d %H:%M %Z'
2026-11-27 23:08 GMT
$ TZ=Foo/Bar date '+%Y-%m-%d %H:%M %Z'
2026-11-27 23:08 GMT
$ TZ=KST-9 date '+%Y-%m-%d %H:%M %Z'
2026-11-28 08:08 KST
```

`TZ` 를 안 주면 윈도우에 설정된 시각이 그대로 나와요. `Asia/Seoul` 을 주는 순간 9시간 전으로 가고 끝에 GMT 가 붙습니다. `America/New_York` 을 줘도 같은 값이에요. 서울과 뉴욕이 같은 시각일 수는 없으니, 둘 다 못 알아듣고 있다는 뜻이죠.

제일 찜찜했던 건 넷째 줄이에요. `Foo/Bar` 는 제가 지어낸 이름인데 오류도 경고도 없이 시각이 나와요. 종료 코드까지 0이라 `set -e` 를 걸어 둔 스크립트도 멈추지 않습니다.

## 지역 이름을 풀어 줄 표가 없어요

리눅스의 `date` 는 `Asia/Seoul` 을 보면 `/usr/share/zoneinfo/Asia/Seoul` 파일을 읽어서 UTC 와 몇 시간 차이인지 알아내요. Git Bash 에서 그 폴더를 열어 봤습니다.

```console
$ ls /usr/share/zoneinfo
/usr/bin/ls: cannot access 'C:/Program Files/Git/usr/share/zoneinfo': No such file or directory
```

폴더가 통째로 없어요. 제가 확인한 건 여기까지예요. 표가 없고, 모르는 이름은 전부 GMT 로 나온다는 것. 런타임 소스까지 따라가 보지는 않았습니다.

돌려 본 환경은 Git for Windows 2.55.0, 같이 깔리는 bash 5.3.15, 윈도우 11 이에요. 다른 버전에서는 폴더가 있을 수도 있으니 위 `ls` 한 줄부터 쳐 보세요.

## 대신 쓰는 방법

### 시차를 직접 적기

```bash
h=$(TZ=KST-9 date +%H)
```

이 꼴은 표를 찾아보지 않고 적힌 숫자로 바로 계산해요. `KST` 는 출력에 붙는 이름표일 뿐이라 아무 글자나 써도 되고, 계산에 쓰이는 건 뒤의 `-9` 예요.

부호가 헷갈려요. 한국은 UTC 보다 9시간 빠른데 `-9` 라고 적습니다. 이 표기에서는 UTC 가 되려면 현지 시각에 몇 시간을 더해야 하는지를 적거든요. `KST+9` 로 적으면 오류 없이 18시간 틀린 시각이 나와요. 아침 8시 12분에 쳐 보니 전날 14시 12분이라고 했습니다.

한국은 서머타임이 없어서 이 한 줄이면 끝나요. 서머타임이 있는 지역은 바뀌는 날짜 규칙까지 적어야 해서 저는 그럴 때 아래 방법을 씁니다.

### node 로 시각 뽑기

```console
$ node -e "console.log(new Date().toLocaleString('sv-SE',{timeZone:'Asia/Seoul'}))"
2026-11-28 08:09:00
$ node -e "console.log(new Date().toLocaleString('sv-SE',{timeZone:'America/New_York'}))"
2026-11-27 18:09:00
```

node 는 시간대 표를 자기 안에 들고 다녀서 Git Bash 안에서 불러도 지역 이름을 알아들어요. `sv-SE` 는 스웨덴 로캘인데 `2026-11-28 08:09:00` 꼴로 찍어 줘서 스크립트에서 잘라 쓰기 편해요. 시만 필요하면 `{timeZone:'Asia/Seoul',hour:'2-digit',hour12:false}` 로 줄이면 됩니다.

여기도 걸리는 데가 하나 있었어요. `TZ=America/New_York node -e "console.log(new Date().toString())"` 처럼 환경 변수로 바꾸려고 하면 제 PC 에서는 그대로 GMT+0900 이 나왔어요. 옵션의 `timeZone` 으로 넘겨야 합니다. node 는 v26.13.0 이었어요.

## 내 스크립트에도 있는지 찾기

```bash
grep -rnE "TZ=[A-Za-z_]+/" --include="*.sh" .
```

`TZ=` 뒤에 빗금이 들어간 지역 이름만 잡아요. `TZ=KST-9` 는 안 걸립니다. 저희 저장소는 돌려 보니 남은 곳이 없었어요. 처음 그 한 군데가 전부였습니다.

같은 스크립트를 리눅스와 윈도우에서 다 돌린다면 `KST-9` 쪽을 쓰세요. POSIX 표준 표기라 양쪽에서 같은 뜻으로 읽힙니다.

이런 스크립트들이 굴리는 사이트는 [찬스툴](https://chanstool.com)이에요. 연봉 실수령액이나 디데이 같은 계산기를 모아 둔 곳입니다.
