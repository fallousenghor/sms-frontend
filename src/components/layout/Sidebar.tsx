import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Tag, Send, BarChart3,
  LogOut, MessageSquare, Menu, X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../store/auth';
import { cn } from '../../utils';

const NAV = [
  { to: '/',          label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/clients',   label: 'Clients',          icon: Users },
  { to: '/groups',    label: 'Groupes',           icon: Tag },
  { to: '/sms',       label: 'Envoyer SMS',       icon: Send },
  { to: '/campaigns', label: 'Campagnes',         icon: BarChart3 },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-surface-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-brand-600 rounded-xl flex items-center justify-center">
            <MessageSquare size={16} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-surface-900 leading-none text-sm">SMS Bulk</p>
            <p className="text-[10px] text-surface-400 mt-0.5">Plateforme d'envoi</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => cn('sidebar-link', isActive && 'active')}
          >
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-surface-100 p-3">
        <div className="flex items-center gap-3 px-2 py-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 text-xs font-bold shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-surface-800 truncate">{user?.name}</p>
            <p className="text-[10px] text-surface-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="sidebar-link w-full text-red-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={15} />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden btn-secondary p-2"
        onClick={() => setMobileOpen(v => !v)}
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside className={cn(
        'fixed left-0 top-0 h-full w-60 bg-white border-r border-surface-200 z-40 transition-transform duration-300 md:hidden',
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <SidebarContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 lg:w-60 h-screen bg-white border-r border-surface-200 sticky top-0 shrink-0">
        <SidebarContent />
      </aside>
    </>
  );
}
