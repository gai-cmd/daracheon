import { notFound } from 'next/navigation';

// /ja 아래의 없는 주소는 루트 404(한국어) 대신 일본어 404(src/app/ja/not-found.tsx)를 보여 준다.
// 구체적인 라우트가 항상 먼저 매칭되므로 기존 /ja 페이지에는 영향이 없다.
export default function JaCatchAll() {
  notFound();
}
