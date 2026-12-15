import Link from 'next/link';
import {lx} from '@/lib/i18n';
import {PublicNav} from '@/components/public-nav';
import '../classroom.css';

export const metadata={title:'Loop Classroom · Accessibility'};

export default async function ClassroomAccessibility({searchParams}:{searchParams:Promise<{lang?:string}>}){
  const lang=(await searchParams).lang==='en'?'en':'ko',L=lx(lang);
  return <div className="site-page"><PublicNav active="classroom"/><main id="main" className="education-page education-beta" lang={lang}>
    <h1>{L('루프 교육용 접근성','Loop Classroom accessibility')}</h1>
    <p><Link href={`/classroom/accessibility?lang=${lang==='en'?'ko':'en'}`}>{L('English','한국어')}</Link></p>
    <section className="panel"><h2>{L('활동지에서 사용할 수 있는 기능','Features available in worksheets')}</h2>
      <ul>
        <li>{L('활동지 글자 크기를 100%, 125%, 150%, 200%로 선택할 수 있습니다.','Choose 100%, 125%, 150%, or 200% worksheet text size.')}</li>
        <li>{L('읽기 쉬운 글꼴 모드에는 산세리프 글꼴과 더 넓은 글자·줄 간격을 사용합니다.','Readable font mode uses a sans-serif font and more space between letters and lines.')}</li>
        <li>{L('소리 내어 읽기는 기기에 설치된 해당 언어의 로컬 음성을 사용합니다. 사용할 수 있는 음성은 운영체제와 브라우저에 따라 다릅니다.','Read aloud uses an installed local voice for the worksheet language. Voice availability depends on the operating system and browser.')}</li>
      </ul>
    </section>
    <section className="panel"><h2>{L('표준과 학교 검토 자료','Standards and procurement documentation')}</h2>
      <p>{L('교육용 웹 화면은 WCAG 2.1 AA를 목표로 개선하고 있습니다. 제품 전체에 대한 적합성 평가는 진행 전이며, 발행된 접근성 적합성 보고서(ACR)는 아직 없습니다.','The Classroom web experience is being improved toward WCAG 2.1 AA. A product-wide evaluation and published Accessibility Conformance Report (ACR) are pending.')}</p>
      <p><a href="https://www.w3.org/TR/WCAG21/">WCAG 2.1</a>{' · '}<a href="https://www.itic.org/voluntary-product-accessibility-template-vpat/">ITI VPAT</a></p>
      <p>{L('이용에 어려움이 있다면 화면 주소, 브라우저, 문제가 생긴 동작을 알려 주세요. 학생 개인정보는 포함하지 마세요.','Report the page URL, browser, and the action that caused difficulty. Leave out student information.')}</p>
      <Link href="/feedback">{L('접근성 문제 알리기','Report an accessibility issue')}</Link>
    </section>
  </main></div>;
}
