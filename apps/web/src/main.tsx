import { LandingNav } from './Landing'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, HashRouter, NavLink, Link, Route, Routes, useLocation, useMatch } from 'react-router-dom'
import { Wallet, ArrowUpRight, LogOut, Sun, Moon } from 'lucide-react'
import { SessionProvider, local, roles, short, useSession, walletPaused } from './session'
import './style.css'
import Explore from './Explore'
const Desk = lazy(() => import('./Desk'))
const Guide = lazy(() => import('./Guide'))
const onProjectSite = import.meta.env.MODE === 'github'
const Router = onProjectSite ? HashRouter : BrowserRouter
function readTheme() {
  try {
    return localStorage.getItem('tierpact-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}
document.documentElement.dataset.theme = readTheme()
function ThemeControl() {
  const [theme, setTheme] = useState(readTheme)
  const dark = theme === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  const change = () => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      localStorage.setItem('tierpact-theme', next)
    } catch {
      // A blocked preference store should only affect persistence.
    }
  }
  return (
    <button className="theme-control" onClick={change} aria-label={label} title={label} type="button">
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
function App() {
  const { pathname } = useLocation()
  const guide = !!useMatch('/verify/guide')
  const { addr, role, open, loading, wrong, epoch, error } = useSession()
  const account = walletPaused ? (
    <a className="wallet" href={import.meta.env.BASE_URL + 'testing.html'} title="MetaMask flagged this site. Read the test report.">
      <Wallet size={17} /> Wallet paused
    </a>
  ) : local ? (
    <label className="role">
      Act as
      <select
        aria-label="Local account"
        value={role}
        onChange={(e) => open('refresh', Number(e.target.value))}
      >
        {roles.map((x, i) => (
          <option key={x} value={i}>
            {x}
          </option>
        ))}
      </select>
    </label>
  ) : (
    <button
      className="wallet"
      data-session={Boolean(addr || wrong)}
      disabled={loading}
      onClick={() => open(wrong ? 'switch' : addr ? 'forget' : 'connect')}
    >
      {addr ? <LogOut size={16} /> : <Wallet size={17} />}{' '}
      {wrong ? 'Switch to BSC 97' : addr ? short(addr) + ' · Lock' : 'Connect wallet'}
    </button>
  )
  useEffect(() => {
    window.scrollTo(0, 0)
    if (pathname !== '/' && !guide && !epoch) void open()
  }, [pathname, open, epoch, guide])
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      {local && (
        <aside className="local">
          Local simulation · no confidentiality <span>Hardhat 31337 · disposable accounts</span>
        </aside>
      )}
      {pathname === '/' ? (
        <LandingNav account={account} error={error} />
      ) : (
        <header className="bar">
          <div className="wrap nav">
            <Link to="/" className="brand">
              <img src={import.meta.env.BASE_URL + 'brand.svg'} alt="" width="36" height="36" />
              tierpact.
            </Link>
            <nav aria-label="Main">
              {[
                ['/', 'Explore'],
                ['/rounds', 'Rounds'],
                ['/orders', 'My orders'],
                ['/verify', 'Verify'],
              ].map(([to, label]) => (
                <NavLink key={to} to={to}>
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="nav-tools">
              {!local && (
                <Link className="chain-link" to="/rounds" title="Browse BSC Testnet rounds on chain 97">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="m12 0 7 7-2.6 2.6L12 5.2 7.6 9.6 5 7Zm0 24-7-7 2.6-2.6 4.4 4.4 4.4-4.4L19 17ZM0 12l3-3 3 3-3 3Zm18 0 3-3 3 3-3 3Zm-9.5 0L12 8.5l3.5 3.5-3.5 3.5Z" />
                  </svg>
                  BSC Testnet
                </Link>
              )}
              <ThemeControl />
              {(!guide || addr || walletPaused) && account}
            </div>
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p className="wrap">Opening public records…</p>}>
          <Routes>
            <Route path="/" element={<Explore theme={<ThemeControl />} />} />
            <Route path="/verify/guide" element={<Guide />} />
            {['/rounds', '/orders', '/verify', '/rounds/:id', '/verify/:id'].map((path) => (
              <Route path={path} key={path} element={<Desk key={epoch + pathname} />} />
            ))}
            <Route
              path="*"
              element={
                <div className="wrap desk">
                  <h1>Page unavailable</h1>
                  <Link to="/">Back to Explore</Link>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </main>
      <footer>
        <div className="wrap">
          <strong>
            <img src={import.meta.env.BASE_URL + 'brand.svg'} width="22" height="22" alt="" />
            tierpact.
          </strong>
          <span>Buy together. Keep budgets private.</span>
          {import.meta.env.PROD && !local && (
            <a href={import.meta.env.BASE_URL + 'testing.html'}>Test report <ArrowUpRight size={14} /></a>
          )}
          {onProjectSite && import.meta.env.PROJECT_VIDEO && (
            <a href={import.meta.env.BASE_URL + 'watch/'}>Watch walkthrough</a>
          )}
          <Link to="/verify">
            Public receipts <ArrowUpRight size={14} />
          </Link>
        </div>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <Router>
    <SessionProvider>
      <App />
    </SessionProvider>
  </Router>,
)
