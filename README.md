# HARU, Archive of think

개인의 하루와 생각을 기록하는 Soft Light 다이어리입니다.

## 기능
- C안 Soft Light 디자인, 라이트/다크 모드, 모바일 반응형
- 월별 캘린더, 일기 작성·조회·수정·삭제, 검색
- Word/Excel/CSV 가져오기 및 브라우저 임시저장
- 대표 감정 자동 추천 및 날짜별 감정 인덱스
- 브라우저 로컬 저장 및 선택적 클라우드 이전
- GPT 전용 저장 API와 Supabase PostgreSQL 직접 연동 (Notion 미사용)

## Vercel 배포
GitHub 저장소를 Vercel에 Import하고 Framework Preset을 Other로 설정합니다. 환경변수는 .env.example을 참고하여 설정합니다.

| 변수 | 용도 |
|---|---|
| SUPABASE_URL | Supabase Project URL |
| SUPABASE_SECRET_KEY | 서버 전용 sb_secret_ 키 (브라우저 노출 금지) |
| HARU_WEB_KEY | 웹 조회/수정 전용 인증키 |
| HARU_GPT_KEY | GPT 일기 등록 전용 인증키 |

인증키는 서로 다른 32자 이상의 무작위 문자열을 사용하세요. 실제 일기, 인증키, .env 파일은 GitHub에 등록하지 마세요. 서버 연결 후 웹 화면에서 웹 전용 키를 입력하면 클라우드 일기를 볼 수 있습니다. 브라우저의 기존 일기는 직접 이전을 선택할 때만 복사됩니다.

## GPT 연동
POST /api/gpt-save 에 Authorization: Bearer <HARU_GPT_KEY> 및 Content-Type: application/json 헤더와 아래 형식의 데이터를 전달합니다.

```json
{"date":"2026-12-01","title":"예시 일기","body":"예시 본문입니다.","mood":"평온"}
```

대표 감정은 감사, 평온, 기쁨, 뿌듯, 설렘, 피곤, 답답, 슬픔, 불안, 아쉬움, 분노, 외로움, 사색 중 하나입니다. 동일 날짜·제목·본문의 재전송은 중복 등록되지 않습니다.

GPT-INSTRUCTIONS.txt와 gpt-action.json은 인증된 API 호출 기능이 있는 클라이언트의 연결용 예시입니다. 일반 ChatGPT 채팅에서 자동으로 외부 API를 호출할 수 있는 것은 아니며 별도 인증된 연결 구성이 필요합니다. OpenAPI 파일의 서버 URL은 실제 배포 주소로 변경해야 합니다.

## 테스트
`npm test`로 모의 API 테스트를 실행합니다. 실제 배포 및 Supabase 연결, GPT 클라이언트 연동 테스트는 별도로 필요합니다.

## 개인정보
Notion 연동은 제거했습니다. 배포 파일에는 실제 개인 일기 및 실사용 인증값을 포함하지 않습니다. 개인용 서비스이므로 GitHub 저장소의 Private 설정을 권장합니다.

## 개인 전용 배포
Vercel의 Security → Deployment Protection에서 Vercel Authentication 및 All Deployments를 선택하고, 공유 링크와 예외를 설정하지 않습니다. 노트북과 모바일에서 같은 본인 계정으로 로그인하고 HARU 웹 전용 키로 클라우드 저장소를 연결합니다. 이는 계정 기반 제한이며 물리적 기기 2대만 허용하는 기능은 아닙니다. Vercel 로그인 없이 접근하는 GPT API는 향후 별도의 안전한 인증 연동이 필요합니다. 실제 일기를 입력하기 전에 로그아웃/시크릿 모드에서 접근이 차단되는지 확인하세요.

## Supabase 설정
1. 전용 Free 프로젝트를 생성하고 Data API를 활성화합니다.
2. SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다. 기존 데이터를 삭제하지 않습니다. RLS 및 GRANT로 anon/authenticated 직접 접근을 차단합니다.
3. Vercel Production 환경변수에 SUPABASE_URL, SUPABASE_SECRET_KEY, HARU_WEB_KEY, HARU_GPT_KEY를 설정하고 재배포합니다. Secret key는 서버에서만 사용합니다. 기존 웹 인증키를 알고 있으면 그대로 사용할 수 있습니다. 레거시 service_role 키는 SUPABASE_SERVICE_ROLE_KEY로도 지원합니다.
4. HARU의 GPT 연동에서 웹 전용 인증키를 입력하고 테스트 일기로 노트북과 모바일 동기화를 검증합니다. 기존 로컬 일기는 직접 이전을 선택한 경우에만 복사됩니다. 기존 Redis 데이터는 자동 이전하지 않습니다.
5. Supabase Auth 이메일 로그인은 아직 구현하지 않았으며, 기존 HARU 웹 인증키 및 Vercel 접근 제한을 유지합니다. 무료 프로젝트는 장기간 활동이 없으면 일시정지될 수 있으므로 백업을 권장합니다.

## Windows 데스크톱 앱 (PWA)
Chrome 또는 Edge에서 HARU 운영 주소를 열고 브라우저의 앱 설치 메뉴 또는 화면의 앱 설치 버튼(지원 브라우저에서만 표시)을 이용합니다. 독립 창, 시작 메뉴 및 작업 표시줄 고정을 지원합니다. 서비스 워커나 오프라인 일기 캐시는 추가하지 않았으며, 기존 클라우드 인증과 저장 로직은 변경하지 않았습니다. 인터넷 연결 및 기존 HARU 인증이 필요합니다.
