# 문의 폼 Turnstile 연동

> 현재 문의 페이지는 최종 전송 시 메일 앱을 여는 mailto 방식으로 동작하며, 이 문서의 Turnstile 위젯과 요청 API는 페이지에서 호출하지 않습니다. 서버 접수 방식을 다시 활성화할 때 이 계약을 사용합니다.

## 적용 범위

기존 위젯의 공개 사이트 키를 사용하며 새 위젯을 만들지 않습니다. 시크릿 키는 이 저장소와 브라우저 코드에 포함하지 않습니다.

| 항목 | 값 |
| --- | --- |
| 보호 대상 | 문의 폼의 최종 전송 |
| 기존 API | `POST https://work.cultr.camp/request` |
| Siteverify에서 확인할 action | `contact` |
| 요청 본문의 토큰 필드 | `cf-turnstile-response` |

프론트엔드는 입력 내용 검토 단계에서 Cloudflare 공식 스크립트를 불러오고 위젯을 명시적으로 렌더링합니다. 확인이 완료되기 전에는 전송 버튼을 비활성화합니다. 작은 화면에서도 표시할 수 있도록 compact 크기를 사용합니다.

토큰은 문의 내용 요약, 복사, 다운로드와 브라우저 저장소에 포함하지 않습니다. 전송 시에만 JSON 본문에 추가합니다. 완료·실패·타임아웃 등 전송 시도 후에는 토큰을 재사용하지 않고 해당 위젯을 초기화합니다. 입력 수정 시에는 기존 위젯을 제거하고, 검토 단계로 돌아오면 새로 렌더링합니다. 실제 문의의 `requestId`는 같은 내용의 재시도에서 유지하되, Turnstile 토큰은 매번 새로 받습니다.

## API 요청 예시

다음은 가상 데이터입니다. 토큰 자리는 실제 위젯에서 받은 값으로 바꿔야 합니다.

```json
{
  "service": "development",
  "project": "예약 서비스 개발",
  "email": "requester@example.com",
  "message": "예약 접수와 관리 기능을 개발하고 싶습니다.",
  "systems": "기존 HTTP API",
  "budget": "undecided",
  "timeline": "undecided",
  "privacyConsent": true,
  "requestId": "00000000-0000-4000-8000-000000000001",
  "cf-turnstile-response": "REPLACE_WITH_FRESH_WIDGET_TOKEN"
}
```

## 개발 중인 서버에 적용할 검증

위젯 확인만으로 서버 요청이 보호되지는 않습니다. 기존 `/request` 핸들러는 문의를 저장하거나 전달하기 전에 다음을 확인해야 합니다.

1. `cf-turnstile-response`가 비어 있지 않은 문자열이며 2,048자를 넘지 않는지 확인합니다.
2. 서버의 비밀 관리 기능에서 `TURNSTILE_SECRET`을 읽어 `https://challenges.cloudflare.com/turnstile/v0/siteverify`에 POST합니다. 본문에는 `secret`과 `response`를 포함합니다. 브라우저에서 Siteverify를 호출하지 않습니다.
3. 정상 HTTP 응답과 JSON을 받았는지, `success === true`인지 확인합니다.
4. 반환된 `action`이 `contact`인지 확인합니다.
5. 반환된 `hostname`이 배포 환경에서 승인한 홈페이지 호스트인지 확인합니다. 허용 목록은 서버 설정으로 관리하고 비어 있으면 거절합니다. 운영 환경에는 `localhost`나 `127.0.0.1`을 포함하지 않습니다.
6. 검증 실패·토큰 누락·만료·재사용·호스트/action 불일치·검증 서비스 오류일 때 기존 문의 처리 로직을 실행하지 않습니다. 검증 실패는 HTTP 403으로 응답합니다.
7. 검증을 통과한 뒤 기존 문의 검증·중복 접수 방지·저장·회신 로직을 실행합니다. 서버에서 접수를 확정한 경우에만 기존 성공 응답을 반환합니다.

동일 토큰의 재사용을 허용하지 않고, 문의 접수도 `requestId`를 기준으로 중복 처리하지 않아야 합니다. Cloudflare의 재사용 감지는 전파 지연이 있을 수 있으므로 서버의 중복 처리 방지를 별도로 유지합니다.

같은 문의를 재시도할 때 토큰은 달라지므로, 접수 중복 여부를 판단할 본문 비교에서는 `cf-turnstile-response`를 제외합니다. 기존 `requestId`로 접수된 문의와 실제 상담 내용이 일치하면 새 문의를 만들지 않고 기존 접수 결과를 반환합니다.

시크릿을 채팅·소스 코드·명령 인자·로그에 넣지 마세요. 아직 확인된 서버나 비밀 저장 위치가 없으므로 시크릿 조회·저장은 수행하지 않았습니다. 기존 위젯의 허용 도메인과 설정도 변경하지 않았습니다.

## 검증 상태

로컬 테스트는 대체 위젯 API와 대체 HTTP 응답을 사용합니다. 실제 CAPTCHA를 해결하거나 운영 API에 문의를 전송하지 않습니다. 브라우저에 실제 위젯이 표시되는지 확인하는 것과 서버의 Siteverify 검증은 별개입니다.

서버 연동 후에는 승인된 호스트에서 새 실제 토큰으로 접수가 성공하는지 확인하고, 같은 토큰의 재사용·만료·토큰 누락·다른 action/hostname의 요청이 거절되는지 확인해야 합니다. 현재 운영 서버의 검증과 실제 접수·재사용 거절 테스트는 미완료입니다.

## 공식 문서

- [기존 위젯 연동 절차](https://developers.cloudflare.com/turnstile/spin/prompt.md)
- [위젯 렌더링](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)
- [토큰의 서버 측 검증과 유효 기간·재사용](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [콜백·초기화·위젯 크기](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/)
