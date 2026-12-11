import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { SITE } from '../lib/format'
import { postIndexQuery } from '../lib/queries'
import { Logo } from './Header'
import { GithubIcon } from './Icons'

// 빌드·접속 시점의 연도면 충분해서 렌더 밖에서 한 번만 계산해요.
const YEAR = new Date().getFullYear()

export function Footer() {
  const { data } = useQuery(postIndexQuery)
  const topTags = data?.tags.slice(0, 3) ?? []
  // 소개 문구는 노션 Posts 데이터베이스 설명이에요. 불러오기 전이나 실패했을 때는 기본 문구를 보여줘요.
  const description = data?.site.description ?? SITE.description

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__intro">
            <Logo />
            <p>{description}</p>
          </div>
          <div className="site-footer__cols">
            {topTags.length > 0 && (
              <nav className="site-footer__col" aria-label="자주 쓴 태그">
                <h2>태그</h2>
                <ul>
                  {topTags.map((t) => (
                    <li key={t.name}>
                      <Link to="/" search={{ tag: t.name }} hash="articles">
                        {t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <nav className="site-footer__col" aria-label="채널">
              <h2>채널</h2>
              <ul>
                <li>
                  <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                    GitHub
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© {YEAR} {SITE.name}</span>
          <div className="site-footer__social">
            <a href={SITE.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
              <GithubIcon size={16} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
