---
title: "Git Bash 에서 넘긴 한글 인자, 깨진 줄 알았는데 바이트를 찍어 보니 멀쩡했어요"
description: "Windows Git Bash 에서 파이썬과 node 로 한글 인자를 넘겼더니 터미널에는 물음표 덩어리가 찍혔어요. 같은 값을 hex 로 찍어 보니 UTF-8 그대로 들어와 있었고, 깨진 건 출력 쪽이었습니다."
date: 2026-12-21 18:00:00 +0900
tags: [Git Bash, Windows, 파이썬, UTF-8]
image: /assets/img/korean-argv-bytes/term.png
hook_alt: 터미널엔 물음표 덩어리가 찍혔는데 hex 는 ec9b90 으로 시작했어요 / 한글 지시문을 매번 파일로 돌려 넘기고 있었어요 / Git Bash 에서 넘긴 한글은 어디서 깨지는 걸까요
---

한글 지시문을 명령 인자로 넘길 때마다 깨질까 봐 UTF-8 파일에 따로 적어서 넘겨 왔어요. 이번에 정말 깨지는지 직접 확인해 봤습니다. 받은 인자를 그대로 찍는 `p.py` 에 `원고 담당 회차` 를 넘겼더니 이렇게 나왔어요.

```console
$ python p.py "원고 담당 회차"
���� ��� ȸ��
```

`p.py` 는 두 줄이에요.

```python
import sys
print(sys.argv[1])
```

여기까지만 보면 **인자가 깨진 것** 같아요. 그런데 같은 값을 글자가 아니라 바이트로 찍으면 얘기가 달라졌어요.

## 1단계: 받은 값을 바이트로 찍어요

`a.py` 는 인자 하나를 받아 글자 수, 바이트 수, UTF-8 hex 를 찍어요.

```python
import sys
a = sys.argv[1]
print(len(a), len(a.encode("utf-8")), a.encode("utf-8").hex())
```

```console
$ python a.py "원고 담당 회차"
8 20 ec9b90eab3a020eb8bb4eb8bb920ed9a8cecb0a8
```

글자 수는 8이고 `원` 은 `ec9b90` 으로 시작해요. UTF-8 한글은 한 글자가 3바이트예요. 한글 6자는 18바이트, 공백 2개는 2바이트라 합이 20바이트고, hex 로는 40자입니다. 위 값이 딱 40자예요. 파이썬은 인자를 멀쩡히 받았어요.

## 2단계: node 로 같은 인자를 넘겨요

파이썬 쪽 문제일 수도 있어서 node 에도 같은 값을 넘겼어요. `a.mjs` 는 같은 세 값을 찍어요.

```js
const a = process.argv[2];
console.log(a.length, Buffer.byteLength(a), Buffer.from(a).toString("hex"));
```

```console
$ node a.mjs "원고 담당 회차"
8 20 ec9b90eab3a020eb8bb4eb8bb920ed9a8cecb0a8
```

길이도 바이트 수도 hex 도 같아요. **Git Bash 가 넘긴 인자 자체는 UTF-8 로 정확했다**는 뜻이에요.

## 3단계: 깨진 건 출력이에요

파이프로 받은 환경에서 파이썬 출력 인코딩을 확인했어요.

```console
$ python -c "import sys;print(sys.stdout.encoding)"
cp949
```

코드 페이지 949 환경이라 **파이썬이 한글을 cp949 바이트로 내보냈고, 받는 쪽은 UTF-8 로 읽다가 물음표 덩어리를 만들었어요**. 같은 글자를 cp949 로 바꾸면 `bff8b0ed20b4e3b4e720c8b8c2f7` 이에요. 위 깨진 줄은 이 바이트를 UTF-8 로 읽은 모양입니다.

출력을 UTF-8 로 맞추는 방법 두 가지를 `p.py` 로 돌려 봤어요.

```console
$ PYTHONIOENCODING=utf-8 python p.py "원고 담당 회차"
원고 담당 회차

$ python -X utf8 p.py "원고 담당 회차"
원고 담당 회차
```

둘 다 정상으로 나왔어요.

![깨진 출력, hex 출력, 환경변수로 고친 출력을 한 화면에 옮긴 터미널 그림](/assets/img/korean-argv-bytes/term.png)
*직접 돌린 출력을 글자 그대로 옮겨 그림으로 만들었어요.*

## 증상별로 보면

| 증상 | 원인 | 해결 |
|---|---|---|
| print 한 한글이 물음표 덩어리 | stdout 인코딩 cp949, 받는 쪽은 UTF-8 | `PYTHONIOENCODING=utf-8` 또는 `python -X utf8` |
| 인자가 깨졌는지 헷갈림 | 글자로는 구분이 안 됨 | `.encode("utf-8").hex()` 로 바이트 확인 |

못 해 본 것도 적어 둘게요. 11월 29일에는 `PYTHONIOENCODING=utf-8` 이 같은 환경에서 여전히 깨졌다고 메모했는데, 오늘은 정상이었어요. 출력을 받는 쪽(파이프, 터미널 창)에 따라 달라질 수 있어서 어느 쪽이 맞다고 단정하지 않을게요. 한글 인자를 직접 받는 Orca CLI 는 되돌려 주는 명령이 마땅치 않아 확인하지 못했어요.

기준은 Python 3.14.7, node v26.13.0, 코드 페이지 949, Git Bash 이고 2026년 12월 21일에 돌렸어요. 파이썬 UTF-8 모드는 [PEP 540](https://peps.python.org/pep-0540/) 에 정리돼 있어요.
