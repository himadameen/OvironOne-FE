import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { POS_NAV } from '@/pages/admin/pos/pos-nav'

export function PosSubnav() {
  return (
    <nav className="flex flex-wrap gap-2" aria-label="POS sections">
      {POS_NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn('profile-section-chip', isActive && 'profile-section-chip--active')
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}