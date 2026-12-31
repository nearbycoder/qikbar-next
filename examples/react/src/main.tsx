import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Qikbar, useItems, type Item } from '@qikbar/qikbar/react'
import './styles.css'

const pages = ['Orders', 'Customers', 'Settings']

const seed = [
  { id: 1042, name: 'Ada Lovelace', total: 128 },
  { id: 1041, name: 'Grace Hopper', total: 64 },
  { id: 1040, name: 'Alan Turing', total: 256 },
  { id: 1039, name: 'Katherine Johnson', total: 32 },
]

function App() {
  const [page, setPage] = useState('Orders')

  return (
    <>
      <Qikbar
        items={[
          ...pages.map((title) => ({ title, href: `/${title}`, icon: title === 'Settings' ? 'settings' : title === 'Orders' ? 'cart' : 'users', section: 'Pages' })),
          { title: 'Toggle dark mode', icon: 'moon', shortcut: 'mod+shift+d', run: () => void document.documentElement.classList.toggle('dark') },
          { title: 'Invite a teammate', icon: 'mail', args: [{ name: 'email', placeholder: 'Email' }], run: ({ args }) => ({ toast: `Invited ${args.email}` }) },
        ]}
        navigate={(href) => setPage(href.slice(1))}
        launcher="touch"
      />
      <header>
        <strong>Acme</strong>
        <nav>
          {pages.map((p) => (
            <button key={p} aria-current={p === page ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>
          ))}
        </nav>
        <button className="search" data-qikbar-open>Search <kbd>⌘K</kbd></button>
      </header>
      <main>
        <h1>{page}</h1>
        {page === 'Orders' ? <Orders /> : <p>Nothing here yet. Press <kbd>⌘K</kbd> to go somewhere else.</p>}
      </main>
    </>
  )
}

/** Its items are in the bar only while this page is shown, and always see the current orders. */
function Orders() {
  const [orders, setOrders] = useState(seed)

  useItems(orders.map((o): Item => ({
    id: `order-${o.id}`,
    title: `Order ${o.id}`,
    subtitle: o.name,
    hint: `$${o.total}`,
    icon: 'cart',
    section: 'Orders',
    run: ({ toast }) => {
      setOrders(orders.filter((x) => x !== o))
      toast({ title: `Shipped order ${o.id}`, kind: 'ok', undo: () => setOrders(orders) })
    },
  })))

  return (
    <>
      <p>Press <kbd>⌘K</kbd>, type an order number or a name, and press <kbd>↵</kbd> to ship it.</p>
      <table>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}><td>{o.id}</td><td>{o.name}</td><td>${o.total}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
